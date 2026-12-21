// The E2E setup cache: artifacts setup would otherwise make on every run, each kept in a directory
// named by its key (e2e/setup-cache-key.ts), so an artifact whose inputs changed is never found.
// Locally the directory is gitignored; on CI the Actions cache saves and restores it under the
// same keys (`pnpm e2e:cache-keys`).
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import {
  cp,
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rename,
  rm,
  stat,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type { SourceFile } from "./setup-cache-key.ts";

const repoRoot = fileURLToPath(new URL("../", import.meta.url));

// A run that started on an older entry may still be serving it, so an entry is removed only once
// nothing has used it for this long.
const UNUSED_FOR_MS = 60 * 60 * 1000;
// Listing the checkout's files takes well under a second; a hung git fails the setup instead.
const GIT_TIMEOUT_MS = 30_000;

/** The paths `git ls-files` lists with `args`, relative to the repository root. */
function gitFiles(args: readonly string[]): string[] {
  const listed = spawnSync("git", ["ls-files", "-z", ...args], {
    cwd: repoRoot,
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
    timeout: GIT_TIMEOUT_MS,
  });
  if (listed.error) throw new Error(`git ls-files failed: ${listed.error.message}`);
  if (listed.status !== 0) throw new Error(`git ls-files failed: ${listed.stderr}`);
  return listed.stdout.split("\0").filter(Boolean);
}

/**
 * The checkout's files (tracked, untracked but not ignored, and the ignored ones `ignoredInputs`
 * names as git pathspecs) that `isInput` accepts, as they are on disk. Throws outside a git
 * checkout, where it can't tell what the inputs are.
 */
export async function checkoutFiles(
  isInput: (path: string) => boolean,
  ignoredInputs: readonly string[],
): Promise<SourceFile[]> {
  const listed = gitFiles(["--cached", "--others", "--exclude-standard"]);
  const ignored =
    ignoredInputs.length > 0
      ? gitFiles(["--others", "--ignored", "--exclude-standard", "--", ...ignoredInputs])
      : [];
  const paths = [...new Set([...listed, ...ignored])].filter(isInput);
  const files = await Promise.all(
    paths.map(async (path) => {
      // A tracked file deleted on disk is still in the index; as it isn't built, it isn't an input.
      const content = await readFile(join(repoRoot, path)).catch(() => null);
      return content && { path, content };
    }),
  );
  return files.filter((file) => file !== null);
}

export interface CachedArtifact {
  /** The entry's absolute path. */
  dir: string;
  /** Whether the entry was already there, rather than made by this call. */
  reused: boolean;
}

/**
 * The artifact for `key` cached in `cacheDir` (relative to the repository root): the cached entry if there is one, otherwise one made by `make`
 * (into the empty directory it is given) and cached. An entry appears whole or not at all, so two
 * runs making the same entry at once both get a complete one.
 */
export async function cachedArtifact(
  cacheDir: string,
  key: string,
  make: (dir: string) => Promise<void>,
): Promise<CachedArtifact> {
  const root = join(repoRoot, cacheDir);
  const dir = join(root, key);
  if (existsSync(dir)) {
    await markUsed(dir);
    return { dir, reused: true };
  }
  await mkdir(root, { recursive: true });
  // The entry is made outside the checkout: on Windows, something watching the checkout (an
  // editor's file watcher) can hold a directory open once files are written into it, and Windows
  // won't rename a directory that is open.
  const scratch = await mkdtemp(join(tmpdir(), "wellkin-e2e-making-"));
  try {
    await make(scratch);
    await markUsed(scratch);
    await moveInto(root, scratch, dir);
  } catch (error) {
    await rm(scratch, { recursive: true, force: true });
    // Another run made the same entry first.
    if (!existsSync(dir)) throw error;
  }
  await removeUnused(root, dir);
  return { dir, reused: false };
}

/**
 * Moves `from` to `to` in one step. Where the temporary directory is on another file system than
 * the cache (a tmpfs), it is copied next to `to` first, so the entry still appears whole.
 */
async function moveInto(root: string, from: string, to: string): Promise<void> {
  try {
    await rename(from, to);
  } catch (error) {
    if (!(error instanceof Error && "code" in error && error.code === "EXDEV")) throw error;
    const near = await mkdtemp(join(root, ".making-"));
    try {
      await cp(from, near, { recursive: true });
      await rename(near, to);
    } finally {
      await rm(near, { recursive: true, force: true });
    }
  }
}

// Times come from the file system, the same clock for every entry, by writing a file in the entry
// and reading back when it was written.
const USED_MARK = ".last-used";

async function markUsed(dir: string): Promise<void> {
  await writeFile(join(dir, USED_MARK), String(process.pid));
}

async function lastUsed(dir: string): Promise<number | undefined> {
  const mark = await stat(join(dir, USED_MARK)).catch(() => stat(dir).catch(() => null));
  return mark?.mtimeMs;
}

/** Removes the entries besides `keep` that went unused for a while before it was made. */
async function removeUnused(root: string, keep: string): Promise<void> {
  const now = await lastUsed(keep);
  if (now === undefined) return;
  for (const name of await readdir(root)) {
    const path = join(root, name);
    if (path === keep) continue;
    const used = await lastUsed(path);
    if (used !== undefined && now - used > UNUSED_FOR_MS) {
      await rm(path, { recursive: true, force: true });
    }
  }
}
