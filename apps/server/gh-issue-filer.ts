// The real issue filer: files a Finding as a GitHub issue through the developer's own `gh`
// login, so no GitHub token ever reaches the browser or `.env`. Dev only: the composition root
// imports it only under dev auth.
import {
  type Finding,
  type FindingKind,
  type IssueFiler,
  IssueFilerError,
  IssueFilerErrorCode,
} from "@wellkin/core/server";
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

const ISSUE_URL = /^https:\/\/\S+\/issues\/(\d+)$/m;

export function ghIssueFiler(run: CommandRunner): IssueFiler {
  return {
    async fileFinding(finding) {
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
          // On standard input: a long note could pass the command line's length limit.
          "--body-file",
          "-",
        ],
        stdin: issueBody(finding),
        timeoutMs: GH_TIMEOUT_MS,
      });
      const stdout = succeeded(result, "gh issue create");
      const created = ISSUE_URL.exec(stdout);
      if (!created?.[1]) {
        throw new IssueFilerError(
          IssueFilerErrorCode.FilingFailed,
          `gh issue create answered without an issue link: ${stdout.trim() || "(nothing)"}`,
        );
      }
      return { number: Number(created[1]), url: created[0], warnings: [] };
    },
  };
}

/** The issue body, in a fixed layout so an agent can read it reliably. */
function issueBody({ note, context, evidence, revision }: Finding): string {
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
