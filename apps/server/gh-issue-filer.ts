// The real issue filer: files a Finding as a GitHub issue through the developer's own `gh`
// login, so no GitHub token ever reaches the browser or `.env`. Dev only: the composition root
// imports it only under dev auth.
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  type Clock,
  type Finding,
  RECENTLY_CLOSED_DAYS,
  type FindingContext,
  type FindingKind,
  type FindingScreenshot,
  type IssueFiler,
  IssueFilerError,
  IssueFilerErrorCode,
} from "@wellkin/core/server";
import { z } from "zod";
import {
  type Command,
  type CommandResult,
  type CommandRunner,
  commandFailure,
} from "./command-runner.ts";
import { runtimeEvidenceSection } from "./runtime-evidence-markdown.ts";

const LABEL_BY_KIND: Record<FindingKind, string> = { defect: "bug", enhancement: "enhancement" };
const TRIAGE_LABEL = "needs-triage";

// GitHub can be slow to create an issue; a minute still bounds a hung `gh`.
const GH_TIMEOUT_MS = 60_000;

// gh's exit code when it needs `gh auth login` first.
const GH_EXIT_AUTH_REQUIRED = 4;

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

/** What `gh issue view --json parent,body` says of a filed issue. */
const ghFiledIssueSchema = z.object({
  parent: z.object({ number: z.int().positive() }).nullable(),
  body: z.string(),
});

const ISSUE_URL = /^https:\/\/\S+\/issues\/(\d+)$/m;

export interface GhIssueFilerDeps {
  run: CommandRunner;
  /** Dates the window of recently closed tickets. */
  clock: Clock;
}

/** A gh run, with why it failed when it did. */
type GhResult = CommandResult & { failure: string | null };

export function ghIssueFiler({ run, clock }: GhIssueFilerDeps): IssueFiler {
  /** Runs gh, stopped when `signal` aborts. */
  async function gh(
    { signal, stdin }: { signal: AbortSignal | undefined; stdin?: string | undefined },
    ...args: string[]
  ): Promise<GhResult> {
    const command: Command = { executable: "gh", args, stdin, signal, timeoutMs: GH_TIMEOUT_MS };
    const result = await run(command);
    return { ...result, failure: commandFailure(command, result) };
  }

  async function listIssues(signal: AbortSignal | undefined, ...filter: string[]) {
    const listed = await gh(
      { signal },
      "issue",
      "list",
      ...filter,
      "--limit",
      TICKET_LIMIT,
      "--json",
      "number,title,state",
    );
    const stdout = succeeded(listed, "gh issue list");
    const issues = ghIssuesSchema.safeParse(parseJson(stdout));
    if (!issues.success) {
      throw new IssueFilerError(
        IssueFilerErrorCode.FilingFailed,
        `gh issue list answered with something other than issues: ${stdout.trim() || "(nothing)"}`,
      );
    }
    return issues.data;
  }

  return {
    async listTickets(signal) {
      const since = new Date(clock.now().getTime() - RECENTLY_CLOSED_DAYS * DAY_MS);
      const [open, closed] = await Promise.all([
        listIssues(signal, "--state", "open"),
        listIssues(signal, "--state", "closed", "--search", `closed:>=${isoDate(since)}`),
      ]);
      return [...open, ...closed];
    },

    fileFinding(finding, signal) {
      return withIssueBody(finding, async (body) => {
        const warnings: string[] = [];
        /** Runs `gh issue create`, linked to `parent` as its sub-issue when there is one. */
        const createIssue = (parent?: number) =>
          gh(
            { signal, stdin: body.stdin },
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
          );
        /** The issue gh filed, which it still does, exiting non-zero, when an upload fails. */
        const filed = (result: GhResult): CreatedIssue => {
          const issue = body.attached.length > 0 && failedToLink(result) ? issueIn(result) : null;
          if (!issue) return issueFrom(result);
          warnings.push(uploadWarning(result));
          return issue;
        };
        /** Adds `issue` under the ticket after the fact; a warning when even that fails. */
        const addSubIssue = async (ticket: number, issue: CreatedIssue) => {
          const link = await gh(
            { signal },
            "issue",
            "edit",
            String(ticket),
            "--add-sub-issue",
            String(issue.number),
          );
          if (link.failure !== null) {
            warnings.push(
              `Filed, but not linked as a sub-issue of #${ticket} (${link.failure}). Link it by hand.`,
            );
          }
          return { ...issue, warnings };
        };
        /** Makes the Finding a sub-issue of the ticket when filing it with `--parent` failed. */
        const linkAsSubIssue = async (ticket: number, linked: GhResult) => {
          const filedWithParent = issueIn(linked);
          // gh filed nothing: file it again without the parent, then link it.
          if (!filedWithParent) return addSubIssue(ticket, filed(await createIssue()));
          // With nothing to upload, only the parent can have failed.
          if (body.attached.length === 0) return addSubIssue(ticket, filedWithParent);

          // An upload, the parent, or both failed; the issue itself says which.
          const viewed = await gh(
            { signal },
            "issue",
            "view",
            String(filedWithParent.number),
            "--json",
            "parent,body",
          );
          const issue = viewed.failure === null ? filedIssueIn(viewed) : null;
          if (!issue) {
            warnings.push(
              `gh filed it but reported an error (${linked.failure}), and checking it failed (${viewed.failure ?? "unreadable answer"}). Check its screenshots, and that it is a sub-issue of #${ticket}, by hand.`,
            );
            return { ...filedWithParent, warnings };
          }
          // gh rewrites each reference it uploads, so one left pointing at a local file failed.
          if (body.attached.some(({ name }) => issue.body.includes(`](./${name})`))) {
            warnings.push(uploadWarning(linked));
          }
          if (issue.parent?.number === ticket) return { ...filedWithParent, warnings };
          return addSubIssue(ticket, filedWithParent);
        };

        const { ticket } = finding;
        if (ticket === undefined) return { ...filed(await createIssue()), warnings };
        const linked = await createIssue(ticket);
        if (!failedToLink(linked)) return { ...issueFrom(linked), warnings };
        return linkAsSubIssue(ticket, linked);
      });
    },
  };
}

/** A screenshot written to disk for gh to upload, under the name the body references it by. */
type AttachedScreenshot = Omit<FindingScreenshot, "png"> & { name: string };

/** How `gh issue create` reads the body: from standard input, or a file beside the screenshots. */
interface IssueBody {
  args: string[];
  stdin?: string;
  attached: readonly AttachedScreenshot[];
}

/**
 * Runs `work` with the Finding's body ready for gh. With screenshots, gh uploads them from disk:
 * the body goes beside them, so its `./screenshot-N.png` references resolve to the uploads and
 * each lands under Screenshots, not at the end. The files are deleted whatever happens.
 */
async function withIssueBody<T>(finding: Finding, work: (body: IssueBody) => Promise<T>) {
  if (finding.screenshots.length === 0) {
    // On standard input: a long note could pass the command line's length limit.
    return work({ args: ["--body-file", "-"], stdin: issueBody(finding, []), attached: [] });
  }
  const dir = await mkdtemp(join(tmpdir(), "wellkin-finding-"));
  try {
    const attached = await Promise.all(
      finding.screenshots.map(async ({ png, ...taken }, index): Promise<AttachedScreenshot> => {
        const name = `screenshot-${index + 1}.png`;
        await writeFile(join(dir, name), Buffer.from(png, "base64"));
        return { ...taken, name };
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
      attached,
    });
  } finally {
    // Screenshots of the app stay off the disk once filed.
    await rm(dir, { recursive: true, force: true });
  }
}

function uploadWarning(result: GhResult): string {
  return `A screenshot failed to upload; add it to the issue by hand. ${result.failure}`;
}

/** The issue body, in a fixed layout so an agent can read it reliably. */
function issueBody(
  { ticket, note, context, evidence, revision }: Finding,
  screenshots: readonly AttachedScreenshot[],
): string {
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
          ...screenshots.flatMap(({ name, alt, url, persona }) => [
            `![${markdownText(alt)}](./${name})`,
            "",
            persona ? `On ${url} as ${personaText(persona)}` : `On ${url} with no persona selected`,
            "",
          ]),
        ]
      : []),
    "## Context",
    "",
    `- URL: ${context.url}`,
    `- Persona: ${context.persona ? personaText(context.persona) : "none selected"}`,
    `- Viewport: ${context.viewport.width} × ${context.viewport.height}`,
    `- Browser: ${context.userAgent}`,
    `- Commit: ${commit} on ${branch}`,
    `- Time: ${context.capturedAt}`,
    "",
    ...runtimeEvidenceSection(evidence),
  ].join("\n");
}

function personaText({ id, name }: NonNullable<FindingContext["persona"]>): string {
  return `${name} (\`${id}\`)`;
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
function issueFrom(result: GhResult): CreatedIssue {
  const stdout = succeeded(result, "gh issue create");
  const issue = issueIn(result);
  if (!issue) {
    throw new IssueFilerError(
      IssueFilerErrorCode.FilingFailed,
      `gh issue create answered without an issue link: ${stdout.trim() || "(nothing)"}`,
    );
  }
  return issue;
}

function issueIn(result: CommandResult): CreatedIssue | null {
  const created = result.status === "exited" ? ISSUE_URL.exec(result.stdout) : null;
  return created?.[1] ? { number: Number(created[1]), url: created[0] } : null;
}

function filedIssueIn(result: CommandResult): z.infer<typeof ghFiledIssueSchema> | null {
  if (result.status !== "exited") return null;
  return ghFiledIssueSchema.safeParse(parseJson(result.stdout)).data ?? null;
}

/**
 * Whether gh ran and failed in a way linking might explain: worth filing without the link. Not
 * when gh is missing, logged out, hung or cancelled; those fail the same with or without one.
 */
function failedToLink(result: GhResult): boolean {
  return result.status === "exited" && result.failure !== null && !needsLogin(result);
}

function needsLogin(result: CommandResult): boolean {
  return (
    result.status === "exited" &&
    (result.exitCode === GH_EXIT_AUTH_REQUIRED || result.stderr.includes("gh auth login"))
  );
}

/** The command's output when it succeeded; otherwise the IssueFilerError that explains why not. */
function succeeded(result: GhResult, what: string): string {
  if (result.status === "missing") {
    throw new IssueFilerError(
      IssueFilerErrorCode.GhUnavailable,
      "gh isn't installed. Install it from https://cli.github.com, run gh auth login, then try again.",
    );
  }
  if (needsLogin(result)) {
    throw new IssueFilerError(
      IssueFilerErrorCode.GhUnavailable,
      "gh isn't logged in. Run gh auth login, then try again.",
    );
  }
  if (result.failure !== null) {
    // A filing that ran out of time may still have reached GitHub.
    const check =
      result.status === "timed-out"
        ? " Check whether the issue was filed before trying again."
        : "";
    throw new IssueFilerError(
      IssueFilerErrorCode.FilingFailed,
      `${what} failed: ${result.failure}.${check}`,
    );
  }
  return result.status === "exited" ? result.stdout : "";
}

function isoDate(instant: Date): string {
  return instant.toISOString().slice(0, 10);
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}
