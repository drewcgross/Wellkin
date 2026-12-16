// Which gates `pnpm check` runs. A change that touches only prose (Markdown anywhere, or files
// under docs/) can't break the build, tests or bundle, so it runs the light gates only; any other
// file, or no way to tell what changed, runs every gate.
import { spawnSync } from "node:child_process";

export const ALL_GATES = [
  "format:check",
  "lint",
  "typecheck",
  "refs",
  "migrations",
  "test",
  "api:lint",
  "deps",
  "theme",
  "bundle:check",
  "e2e",
] as const;

export const DOCS_GATES = ["format:check", "refs"] as const;

export type Gate = (typeof ALL_GATES)[number];

export const isDoc = (path: string) => path.endsWith(".md") || path.startsWith("docs/");

/** An empty change list runs everything: "nothing changed" is more likely "couldn't tell". */
export function gatesFor(changed: readonly string[]): readonly Gate[] {
  return changed.length > 0 && changed.every(isDoc) ? DOCS_GATES : ALL_GATES;
}

const git = (...args: string[]) => spawnSync("git", args, { encoding: "utf8" });

/**
 * Files changed since `base` (CHECK_BASE, else the merge-base with origin/main), plus uncommitted
 * and untracked files. Undefined when the base can't be resolved, so the caller runs everything.
 */
export function changedFiles(base = process.env.CHECK_BASE): string[] | undefined {
  const from = base ?? git("merge-base", "origin/main", "HEAD").stdout.trim();
  if (!from) return undefined;
  const committed = git("diff", "--name-only", `${from}...HEAD`);
  if (committed.status !== 0) return undefined;
  const working = git("status", "--porcelain", "--untracked-files=all").stdout;
  const paths = [
    ...committed.stdout.split("\n"),
    ...working.split("\n").map((line) => line.slice(3).replace(/^.* -> /, "")),
  ];
  return [...new Set(paths.map((path) => path.trim().replaceAll('"', "")).filter(Boolean))];
}
