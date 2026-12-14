// Migration gate: each package's Drizzle Kit migrations form one unbroken chain. Branches built
// in parallel each add "the next" migration, so a merge can leave two files with one number, a
// journal entry without its SQL, or a snapshot whose prevId skips a step; Drizzle applies the
// first two silently wrong and the third breaks the next `db:generate`.
// Usage: node scripts/check-migrations.ts   (checks every */*/migrations folder)
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

export interface MigrationFolder {
  /** `meta/_journal.json`'s entries, in file order. */
  entries: ReadonlyArray<{ idx: number; tag: string }>;
  /** Names of the folder's `.sql` files. */
  sqlFiles: readonly string[];
  /** `meta/<NNNN>_snapshot.json` by its NNNN prefix; absent when the file is missing. */
  snapshots: ReadonlyMap<string, { id: string; prevId: string }>;
}

const FIRST_PREV_ID = "00000000-0000-0000-0000-000000000000";
const TAG = /^(\d{4})_[\w-]+$/;

export function findMigrationProblems(folder: MigrationFolder): string[] {
  const problems: string[] = [];
  const journalled = new Set(folder.entries.map(({ tag }) => `${tag}.sql`));
  let prevId = FIRST_PREV_ID;
  folder.entries.forEach(({ idx, tag }, position) => {
    const number = TAG.exec(tag)?.[1];
    if (idx !== position) problems.push(`journal entry ${position} has idx ${idx}`);
    if (number === undefined || Number(number) !== position) {
      problems.push(
        `journal entry ${position} is tagged ${tag}; expected ${String(position).padStart(4, "0")}_<name>`,
      );
    }
    if (!folder.sqlFiles.includes(`${tag}.sql`))
      problems.push(`${tag}.sql is in the journal but missing`);
    const snapshot = number === undefined ? undefined : folder.snapshots.get(number);
    if (snapshot === undefined) {
      problems.push(`meta/${number ?? tag}_snapshot.json is missing`);
      return;
    }
    if (snapshot.prevId !== prevId) {
      problems.push(
        `meta/${number}_snapshot.json has prevId ${snapshot.prevId}; expected ${prevId}`,
      );
    }
    prevId = snapshot.id;
  });
  for (const file of folder.sqlFiles) {
    if (!journalled.has(file)) problems.push(`${file} is not in meta/_journal.json`);
  }
  return problems;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

function readJson(path: string): Record<string, unknown> {
  const value: unknown = JSON.parse(readFileSync(path, "utf8"));
  if (!isRecord(value)) throw new Error(`${path} is not a JSON object`);
  return value;
}

function readFolder(dir: string): MigrationFolder {
  const meta = join(dir, "meta");
  const journal = readJson(join(meta, "_journal.json"));
  const entries = (Array.isArray(journal.entries) ? journal.entries : []).map((entry: unknown) => ({
    idx: isRecord(entry) && typeof entry.idx === "number" ? entry.idx : -1,
    tag: isRecord(entry) && typeof entry.tag === "string" ? entry.tag : "",
  }));
  const snapshots = new Map<string, { id: string; prevId: string }>();
  for (const file of readdirSync(meta)) {
    const number = /^(\d{4})_snapshot\.json$/.exec(file)?.[1];
    if (number === undefined) continue;
    const { id, prevId } = readJson(join(meta, file));
    snapshots.set(number, { id: String(id), prevId: String(prevId) });
  }
  const sqlFiles = readdirSync(dir).filter((file) => file.endsWith(".sql"));
  return { entries, sqlFiles, snapshots };
}

function main(): number {
  let failures = 0;
  for (const root of ["apps", "packages", "modules"]) {
    if (!existsSync(root)) continue;
    for (const pkg of readdirSync(root)) {
      const dir = `${root}/${pkg}/migrations`;
      if (!existsSync(join(dir, "meta", "_journal.json"))) continue;
      for (const problem of findMigrationProblems(readFolder(dir))) {
        process.stderr.write(`${dir}: ${problem}\n`);
        failures += 1;
      }
    }
  }
  if (failures > 0) {
    process.stderr.write(
      "Migration check: renumber the newer migration after the other, then re-run that package's `db:generate` so the journal and snapshots chain again (keep any hand-written SQL).\n",
    );
  }
  return failures > 0 ? 1 : 0;
}

if (import.meta.main) process.exitCode = main();
