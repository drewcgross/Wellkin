// Remembers the last tree `pnpm check` passed on, so a re-run on the same files stops at once.
// The tree is every tracked and untracked (not ignored) file as it is on disk, so any edit,
// staged or not, makes a new tree. Ignored files (node_modules, .env) are outside it: after
// `pnpm install` or an .env change, run `pnpm check --fresh`.
import { spawnSync } from "node:child_process";
import {
  copyFileSync,
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
  utimesSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export interface CheckPass {
  tree: string;
  gates: readonly string[];
}

/** A pass covers a run when the tree is the same and it ran every gate the run would. */
export function covers(pass: CheckPass | undefined, tree: string, gates: readonly string[]) {
  return pass?.tree === tree && gates.every((gate) => pass.gates.includes(gate));
}

/**
 * The record after a run passed `ran` on `tree`: only the gates that ran, plus those an earlier
 * pass on the same tree ran, so `--skip e2e` then `--only e2e` together cover both.
 */
export function passAfter(
  previous: CheckPass | undefined,
  tree: string,
  ran: readonly string[],
): CheckPass {
  const before = previous?.tree === tree ? previous.gates : [];
  return { tree, gates: [...new Set([...before, ...ran])] };
}

const git = (cwd: string, args: string[], env?: NodeJS.ProcessEnv) =>
  spawnSync("git", args, { cwd, encoding: "utf8", env: { ...process.env, ...env } });

/**
 * The git tree id of the working tree, untracked files included. Built in a copy of the index,
 * so the real index (what is staged) is untouched. Undefined outside a git checkout.
 */
export function workingTree(cwd = process.cwd()): string | undefined {
  const index = git(cwd, ["rev-parse", "--path-format=absolute", "--git-path", "index"]);
  if (index.status !== 0) return undefined;
  const scratch = mkdtempSync(join(tmpdir(), "wellkin-check-"));
  const env = { GIT_INDEX_FILE: join(scratch, "index") };
  try {
    // The copy keeps the index's file stats, so git re-hashes only files changed since.
    const real = index.stdout.trim();
    if (existsSync(real)) {
      copyFileSync(real, env.GIT_INDEX_FILE);
      // Git re-hashes an entry whose mtime is not older than the index, as a same-size edit in
      // the second of the last index write still matches its stats. A copy with a fresh mtime
      // would make every entry look older, so the copy takes the real index's mtime, rounded
      // down to the second: Node cannot set it to the nanosecond, and older is the safe side.
      const indexSecond = Math.floor(statSync(real).mtimeMs / 1000);
      utimesSync(env.GIT_INDEX_FILE, indexSecond, indexSecond);
    }
    if (git(cwd, ["add", "--all"], env).status !== 0) return undefined;
    const tree = git(cwd, ["write-tree"], env);
    return tree.status === 0 ? tree.stdout.trim() : undefined;
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

/** Per checkout: each worktree has its own node_modules, so its own record. */
function recordPath(cwd: string): string | undefined {
  const path = git(cwd, [
    "rev-parse",
    "--path-format=absolute",
    "--git-path",
    "wellkin-check-pass.json",
  ]);
  return path.status === 0 ? path.stdout.trim() : undefined;
}

function isCheckPass(value: unknown): value is CheckPass {
  return (
    typeof value === "object" &&
    value !== null &&
    "tree" in value &&
    "gates" in value &&
    typeof value.tree === "string" &&
    Array.isArray(value.gates) &&
    value.gates.every((gate) => typeof gate === "string")
  );
}

export function readPass(cwd = process.cwd()): CheckPass | undefined {
  const path = recordPath(cwd);
  if (!path || !existsSync(path)) return undefined;
  try {
    const pass: unknown = JSON.parse(readFileSync(path, "utf8"));
    if (isCheckPass(pass)) return pass;
  } catch {
    // Unreadable falls through to no pass.
  }
  // A torn or hand-edited record means no pass: the check runs.
  return undefined;
}

export function writePass(pass: CheckPass, cwd = process.cwd()): void {
  const path = recordPath(cwd);
  if (path) writeFileSync(path, `${JSON.stringify(pass)}\n`);
}
