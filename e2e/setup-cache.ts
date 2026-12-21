// The E2E setup cache: artifacts setup would otherwise make on every run, each kept in a directory
// named by its key (scripts/e2e-cache-key.ts), so an artifact whose inputs changed is never found.
// Locally the directory is gitignored; on CI the Actions cache saves and restores it under the
// same keys (`pnpm e2e:cache-keys`).
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, readdir, readFile, rename, rm, stat, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type { SourceFile } from "../scripts/e2e-cache-key.ts";

const repoRoot = fileURLToPath(new URL("../", import.meta.url));

/** Where every cached artifact lives, relative to the repository root. */
export const E2E_CACHE_DIR = ".cache/e2e";

// A run that started on an older entry may still be serving it, so an entry is removed only once
// nothing has used it for this long.
const UNUSED_FOR_MS = 60 * 60 * 1000;

/** The directory of every `kind` artifact's entries, relative to the repository root. */
export function cacheDirOf(kind: string): string {
  return `${E2E_CACHE_DIR}/${kind}`;
}

/**
 * The checkout's files (tracked, and untracked but not ignored) that `isInput` accepts, as they
 * are on disk. Throws outside a git checkout, where it can't tell what the inputs are.
 */
export async function checkoutFiles(isInput: (path: string) => boolean): Promise<SourceFile[]> {
  const listed = spawnSync(
    "git",
    ["ls-files", "-z", "--cached", "--others", "--exclude-standard"],
    {
      cwd: repoRoot,
      encoding: "utf8",
      maxBuffer: 64 * 1024 * 1024,
    },
  );
  if (listed.status !== 0) throw new Error(`git ls-files failed: ${listed.stderr}`);
  const paths = listed.stdout.split("\0").filter((path) => path && isInput(path));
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
 * The `kind` artifact for `key`: the cached entry if there is one, otherwise one made by `make`
 * (into the empty directory it is given) and cached. An entry appears whole or not at all, so two
 * runs making the same entry at once both get a complete one.
 */
export async function cachedArtifact(
  kind: string,
  key: string,
  make: (dir: string) => Promise<void>,
): Promise<CachedArtifact> {
  const root = join(repoRoot, cacheDirOf(kind));
  const dir = join(root, key);
  if (existsSync(dir)) {
    await markUsed(dir);
    return { dir, reused: true };
  }
  await mkdir(root, { recursive: true });
  const scratch = await mkdtemp(join(root, ".making-"));
  try {
    await make(scratch);
    await markUsed(scratch);
    await rename(scratch, dir);
  } catch (error) {
    await rm(scratch, { recursive: true, force: true });
    // Another run made the same entry first.
    if (!existsSync(dir)) throw error;
  }
  await removeUnused(root, dir);
  return { dir, reused: false };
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
