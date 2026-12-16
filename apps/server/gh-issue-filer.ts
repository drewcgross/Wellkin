// The real issue filer: files a Finding as a GitHub issue through the developer's own `gh`
// login, so no GitHub token ever reaches the browser or `.env`. Dev only: the composition root
// imports it only under dev auth.
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  type Clock,
  type Finding,
  type FindingKind,
  type IssueFiler,
  IssueFilerError,
  IssueFilerErrorCode,
  type Ticket,
} from "@wellkin/core/server";
import { z } from "zod";
import type { CommandResult, CommandRunner } from "./command-runner.ts";
import { runtimeEvidenceSection } from "./runtime-evidence-markdown.ts";

const LABEL_BY_KIND: Record<FindingKind, string> = {
  defect: "bug",
  enhancement: "enhancement",
};
const TRIAGE_LABEL = "needs-triage";

// GitHub can be slow to create an issue; a minute still bounds a hung `gh`.
const GH_TIMEOUT_MS = 60_000;

// gh's exit code when it needs `gh auth login` first.
const GH_EXIT_AUTH_REQUIRED = 4;

// Recently closed tickets stay linkable, so a defect can be traced to work that already merged.
const RECENTLY_CLOSED_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;
// More than the repository has; gh otherwise stops at 30.
const TICKET_LIMIT = "1000";

const ghIssuesSchema = z.array(
  z.object({
    number: z.int().positive(),
    title: z.string(),
    state: z.enum(["OPEN", "CLOSED"]).transform((state) => (state === "OPEN" ? "open" : "closed")),
  }),
);

const ISSUE_URL = /^https:\/\/\S+\/issues\/(\d+)$/m;

export interface GhIssueFilerDeps {
  run: CommandRunner;
  /** Dates the window of recently closed tickets. */
  clock: Clock;
}

export function ghIssueFiler({ run, clock }: GhIssueFilerDeps): IssueFiler {
  async function listIssues(...filter: string[]): Promise<Ticket[]> {
    const result = await run({
      executable: "gh",
      args: ["issue", "list", ...filter, "--limit", TICKET_LIMIT, "--json", "number,title,state"],
      timeoutMs: GH_TIMEOUT_MS,
    });
    const stdout = succeeded(result, "gh issue list");
    const issues = ghIssuesSchema.safeParse(parseJson(stdout));
    if (!issues.success) {
      throw new IssueFilerError(
        IssueFilerErrorCode.FilingFailed,
        `gh issue list answered with something other than issues: ${stdout.trim() || "(nothing)"}`,
      );
    }
    return issues.data;
  }

  /** Runs `gh issue create`, linked to `parent` as its sub-issue when there is one. */
  function createIssue(finding: Finding, body: IssueBody, parent?: number): Promise<CommandResult> {
    return run({
      executable: "gh",
      args: [
        "issue",
        "create",
        "--title",
        finding.title,
        "--label",
        LABEL_BY_KIND[finding.kind],
        "--label",
        TRIAGE_LABEL,
        ...body.args,
        ...(parent === undefined ? [] : ["--parent", String(parent)]),
      ],
      ...(body.stdin === undefined ? {} : { stdin: body.stdin }),
      timeoutMs: GH_TIMEOUT_MS,
    });
  }

  return {
    async listTickets() {
      const since = new Date(clock.now().getTime() - RECENTLY_CLOSED_DAYS * DAY_MS);
      const [open, closed] = await Promise.all([
        listIssues("--state", "open"),
        listIssues("--state", "closed", "--search", `closed:>=${since.toISOString().slice(0, 10)}`),
      ]);
      return [...open, ...closed];
    },

    fileFinding(finding) {
      return withIssueBody(finding, async (body) => {
        const attaching = finding.screenshots.length > 0;
        const warnings: string[] = [];
        /** The issue gh filed, which it still does, exiting non-zero, when an upload fails. */
        const filed = (result: CommandResult): CreatedIssue => {
          const issue = attaching && failedToLink(result) ? issueIn(result.stdout) : null;
          if (!issue) return issueFrom(result);
          warnings.push(uploadWarning(result));
          return issue;
        };

        const { ticket } = finding;
        if (ticket === undefined) return { ...filed(await createIssue(finding, body)), warnings };

        const linked = await createIssue(finding, body, ticket);
        if (!failedToLink(linked)) return { ...issueFrom(linked), warnings };
        // gh may have filed the issue and failed only at the link; file it again only if it didn't.
        const filedWithParent = issueIn(linked.stdout);
        const issue = filedWithParent ?? filed(await createIssue(finding, body));
        const link = await run({
          executable: "gh",
          args: ["issue", "edit", String(ticket), "--add-sub-issue", String(issue.number)],
          timeoutMs: GH_TIMEOUT_MS,
        });
        if (link.status === "exited" && link.exitCode === 0) {
          // Filed with its parent, and the link holds: what gh failed at was an upload.
          if (filedWithParent && attaching) warnings.push(uploadWarning(linked));
          return { ...issue, warnings };
        }
        warnings.push(
          `Filed, but not linked as a sub-issue of #${ticket} (${whyNot(link)}). Link it by hand.`,
        );
        return { ...issue, warnings };
      });
    },
  };
}

/** How `gh issue create` reads the body: from standard input, or a file beside the screenshots. */
interface IssueBody {
  args: string[];
  stdin?: string;
}

/**
 * Runs `work` with the Finding's body ready for gh. With screenshots, gh uploads them from disk:
 * the body goes beside them, so its `./screenshot-N.png` references resolve to the uploads and
 * each lands under Screenshots, not at the end. The files are deleted whatever happens.
 */
async function withIssueBody<T>(finding: Finding, work: (body: IssueBody) => Promise<T>) {
  if (finding.screenshots.length === 0) {
    // On standard input: a long note could pass the command line's length limit.
    return work({ args: ["--body-file", "-"], stdin: issueBody(finding, []) });
  }
  const dir = await mkdtemp(join(tmpdir(), "wellkin-finding-"));
  try {
    const attached = await Promise.all(
      finding.screenshots.map(async ({ png, alt }, index) => {
        const name = `screenshot-${index + 1}.png`;
        await writeFile(join(dir, name), Buffer.from(png, "base64"));
        return { name, alt };
      }),
    );
    const bodyFile = join(dir, "body.md");
    await writeFile(bodyFile, issueBody(finding, attached));
    return await work({
      args: [
        "--body-file",
        bodyFile,
        ...attached.flatMap(({ name, alt }) => ["--attach", `${join(dir, name)}#${alt}`]),
      ],
    });
  } finally {
    // Screenshots of the app stay off the disk once filed.
    await rm(dir, { recursive: true, force: true });
  }
}

function uploadWarning(result: CommandResult): string {
  return `A screenshot failed to upload; add it to the issue by hand. ${whyNot(result)}`;
}

/** The issue body, in a fixed layout so an agent can read it reliably. */
function issueBody(
  { ticket, note, context, evidence, revision }: Finding,
  screenshots: readonly { name: string; alt: string }[],
): string {
  const persona = context.persona
    ? `${context.persona.name} (\`${context.persona.id}\`)`
    : "none selected";
  const commit = revision.commitSha ? `\`${revision.commitSha}\`` : "unknown";
  const branch = revision.branch ? `\`${revision.branch}\`` : "unknown branch";
  return [
    // Plain text as well as the sub-issue link, so the trace survives where sub-issues aren't shown.
    ...(ticket === undefined ? [] : [`Found while testing #${ticket}`, ""]),
    "## What I saw",
    "",
    note,
    "",
    ...(screenshots.length > 0
      ? [
          "## Screenshots",
          "",
          ...screenshots.flatMap(({ name, alt }) => [`![${markdownText(alt)}](./${name})`, ""]),
        ]
      : []),
    "## Context",
    "",
    `- URL: ${context.url}`,
    `- Persona: ${persona}`,
    `- Viewport: ${context.viewport.width} × ${context.viewport.height}`,
    `- Browser: ${context.userAgent}`,
    `- Commit: ${commit} on ${branch}`,
    `- Time: ${context.capturedAt}`,
    "",
    ...runtimeEvidenceSection(evidence),
  ].join("\n");
}

/** Text that reads as itself inside Markdown's `[...]`. */
function markdownText(text: string): string {
  return text.replace(/[\\[\]]/g, "\\$&");
}

interface CreatedIssue {
  number: number;
  url: string;
}

/** The issue `gh issue create` reports, or the IssueFilerError that explains why there is none. */
function issueFrom(result: CommandResult): CreatedIssue {
  const stdout = succeeded(result, "gh issue create");
  const issue = issueIn(stdout);
  if (!issue) {
    throw new IssueFilerError(
      IssueFilerErrorCode.FilingFailed,
      `gh issue create answered without an issue link: ${stdout.trim() || "(nothing)"}`,
    );
  }
  return issue;
}

function issueIn(stdout: string): CreatedIssue | null {
  const created = ISSUE_URL.exec(stdout);
  return created?.[1] ? { number: Number(created[1]), url: created[0] } : null;
}

/**
 * Whether gh ran and failed in a way linking might explain: worth filing without the link. Not
 * when gh is missing, logged out or hung; those fail the same with or without one.
 */
function failedToLink(result: CommandResult): result is CommandResult & { status: "exited" } {
  return result.status === "exited" && result.exitCode !== 0 && !needsLogin(result);
}

function needsLogin(result: CommandResult & { status: "exited" }): boolean {
  return result.exitCode === GH_EXIT_AUTH_REQUIRED || result.stderr.includes("gh auth login");
}

/** Why a command that should have succeeded didn't, in gh's own words where it gave any. */
function whyNot(result: CommandResult): string {
  if (result.status === "missing") return "gh isn't installed";
  if (result.status === "timed-out") return `gh took longer than ${GH_TIMEOUT_MS / 1000} seconds`;
  return `gh said: ${result.stderr.trim() || `exit ${result.exitCode}`}`;
}

/** The command's output when it succeeded; otherwise the IssueFilerError that explains why not. */
function succeeded(result: CommandResult, what: string): string {
  if (result.status === "missing") {
    throw new IssueFilerError(
      IssueFilerErrorCode.GhUnavailable,
      "gh isn't installed. Install it from https://cli.github.com, run gh auth login, then try again.",
    );
  }
  if (result.status === "timed-out") {
    throw new IssueFilerError(
      IssueFilerErrorCode.FilingFailed,
      `${what} took longer than ${GH_TIMEOUT_MS / 1000} seconds. Check whether the issue was filed before trying again.`,
    );
  }
  if (needsLogin(result)) {
    throw new IssueFilerError(
      IssueFilerErrorCode.GhUnavailable,
      "gh isn't logged in. Run gh auth login, then try again.",
    );
  }
  if (result.exitCode !== 0) {
    throw new IssueFilerError(
      IssueFilerErrorCode.FilingFailed,
      `${what} failed: ${result.stderr.trim() || `exit ${result.exitCode}`}`,
    );
  }
  return result.stdout;
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}
