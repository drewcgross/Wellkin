// Which gates `pnpm check` runs. A change that touches only prose (Markdown anywhere, or files
// under docs/) can't break the build, tests or bundle, so it runs the light gates only; any other
// file, or no way to tell what changed, runs every gate. A selection (`--only`/`--skip`) then
// narrows that set, so CI's jobs can split the gates between them and the prose-only rule still
// decides what any of them runs.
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

/** Gates named by `--only` (just these) or `--skip` (all but these). */
export interface Selection {
  only?: readonly Gate[];
  skip?: readonly Gate[];
}

const isGate = (name: string): name is Gate => (ALL_GATES as readonly string[]).includes(name);

function gateList(flag: string, value: string | undefined): Gate[] {
  const names = value?.split(",").filter(Boolean) ?? [];
  const unknown = names.filter((name) => !isGate(name));
  if (names.length === 0 || unknown.length > 0) {
    throw new Error(
      `${flag} needs comma-separated gates: ${ALL_GATES.join(", ")}. Got ${value ?? "nothing"}.`,
    );
  }
  return names.filter(isGate);
}

/** Reads `--only <gates>` and `--skip <gates>` from the command line; unknown names throw. */
export function selectionFrom(argv: readonly string[]): Selection {
  const selection: Selection = {};
  for (const flag of ["only", "skip"] as const) {
    const at = argv.indexOf(`--${flag}`);
    if (at !== -1) selection[flag] = gateList(`--${flag}`, argv[at + 1]);
  }
  return selection;
}

/** An empty change list runs everything: "nothing changed" is more likely "couldn't tell". */
export const isProseOnly = (changed: readonly string[] | undefined) =>
  changed !== undefined && changed.length > 0 && changed.every(isDoc);

/** Undefined `changed` (`--full`) scopes to every gate; the selection filters after scope. */
export function gatesFor(
  changed: readonly string[] | undefined,
  { only, skip }: Selection = {},
): readonly Gate[] {
  const scoped = isProseOnly(changed) ? DOCS_GATES : ALL_GATES;
  if (only === undefined && skip === undefined) return scoped;
  return scoped.filter((gate) => (only?.includes(gate) ?? true) && !skip?.includes(gate));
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
