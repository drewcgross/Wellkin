// The issue body's runtime evidence section, collapsed so a human can skim past it while an
// agent still reads every entry.
import type { RuntimeEvidence } from "@wellkin/core/server";

/** The section's lines, ending with a blank one. */
export function runtimeEvidenceSection(evidence: readonly RuntimeEvidence[]): string[] {
  return [
    "## Runtime evidence",
    "",
    "<details>",
    `<summary>${summary(evidence)}</summary>`,
    "",
    ...evidence.flatMap((entry) => [heading(entry), "", ...fenced(text(entry)), ""]),
    "</details>",
    "",
  ];
}

function summary(evidence: readonly RuntimeEvidence[]): string {
  const errors = evidence.filter((entry) => entry.kind === "console-error").length;
  const requests = evidence.length - errors;
  if (evidence.length === 0) return "No console errors or failed API calls";
  return [
    errors > 0 && `${errors} console error${errors === 1 ? "" : "s"}`,
    requests > 0 && `${requests} failed API call${requests === 1 ? "" : "s"}`,
  ]
    .filter(Boolean)
    .join(", ");
}

function heading(entry: RuntimeEvidence): string {
  if (entry.kind === "console-error") return `\`console.error\` at ${entry.at}`;
  const outcome = entry.status === null ? "got no response" : `answered ${entry.status}`;
  return `\`${entry.method} ${entry.path}\` ${outcome} at ${entry.at}`;
}

function text(entry: RuntimeEvidence): string {
  return entry.kind === "console-error" ? entry.message : entry.body;
}

/** A code block whose fence is longer than any backtick run inside, so the text can't close it. */
function fenced(content: string): string[] {
  const longestRun = Math.max(0, ...(content.match(/`+/g) ?? []).map((run) => run.length));
  const fence = "`".repeat(Math.max(3, longestRun + 1));
  return [`${fence}text`, content, fence];
}
