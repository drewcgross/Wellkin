// The real issue filer: files a Finding as a GitHub issue through the developer's own `gh`
// login, so no GitHub token ever reaches the browser or `.env`. Dev only: the composition root
// imports it only under dev auth.
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  type FiledFinding,
  type Finding,
  type FindingKind,
  type IssueFiler,
  IssueFilerError,
  IssueFilerErrorCode,
} from "@wellkin/core/server";
import type { CommandResult, CommandRunner } from "./command-runner.ts";

const LABEL_BY_KIND: Record<FindingKind, string> = {
  defect: "bug",
  enhancement: "enhancement",
};
const TRIAGE_LABEL = "needs-triage";

// GitHub can be slow to create an issue; a minute still bounds a hung `gh`.
const GH_TIMEOUT_MS = 60_000;

// gh's exit code when it needs `gh auth login` first.
const GH_EXIT_AUTH_REQUIRED = 4;

const ISSUE_URL = /^https:\/\/\S+\/issues\/(\d+)$/m;

export function ghIssueFiler(run: CommandRunner): IssueFiler {
  return {
    async fileFinding(finding) {
      if (finding.screenshots.length === 0) {
        // On standard input: a long note could pass the command line's length limit.
        return createIssue(run, finding, ["--body-file", "-"], issueBody(finding, []));
      }
      // gh uploads files from disk. The body goes beside them, so its `./screenshot-N.png`
      // references resolve to the uploads and each lands under Screenshots, not at the end.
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
        return await createIssue(run, finding, [
          "--body-file",
          bodyFile,
          ...attached.flatMap(({ name, alt }) => ["--attach", `${join(dir, name)}#${alt}`]),
        ]);
      } finally {
        // Screenshots of the app stay off the disk once filed, whatever happened.
        await rm(dir, { recursive: true, force: true });
      }
    },
  };
}

async function createIssue(
  run: CommandRunner,
  finding: Finding,
  bodyArgs: readonly string[],
  stdin?: string,
): Promise<FiledFinding> {
  const result = await run({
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
      ...bodyArgs,
    ],
    ...(stdin === undefined ? {} : { stdin }),
    timeoutMs: GH_TIMEOUT_MS,
  });
  // gh still files the issue, and prints its link, when an attachment fails to upload; it then
  // exits non-zero. The issue is there, so it is a warning to fix by hand, not a failure.
  if (result.status === "exited" && result.exitCode !== 0 && finding.screenshots.length > 0) {
    const created = ISSUE_URL.exec(result.stdout);
    if (created?.[1]) {
      return {
        number: Number(created[1]),
        url: created[0],
        warnings: [
          `A screenshot failed to upload; add it to the issue by hand. gh said: ${result.stderr.trim() || `exit ${result.exitCode}`}`,
        ],
      };
    }
  }
  const stdout = succeeded(result, "gh issue create");
  const created = ISSUE_URL.exec(stdout);
  if (!created?.[1]) {
    throw new IssueFilerError(
      IssueFilerErrorCode.FilingFailed,
      `gh issue create answered without an issue link: ${stdout.trim() || "(nothing)"}`,
    );
  }
  return { number: Number(created[1]), url: created[0], warnings: [] };
}

/** The issue body, in a fixed layout so an agent can read it reliably. */
function issueBody(
  { note, context, revision }: Finding,
  screenshots: readonly { name: string; alt: string }[],
): string {
  const persona = context.persona
    ? `${context.persona.name} (\`${context.persona.id}\`)`
    : "none selected";
  const commit = revision.commitSha ? `\`${revision.commitSha}\`` : "unknown";
  const branch = revision.branch ? `\`${revision.branch}\`` : "unknown branch";
  return [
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
  ].join("\n");
}

/** Text that reads as itself inside Markdown's `[...]`. */
function markdownText(text: string): string {
  return text.replace(/[\\[\]]/g, "\\$&");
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
  if (result.exitCode === GH_EXIT_AUTH_REQUIRED || result.stderr.includes("gh auth login")) {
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
