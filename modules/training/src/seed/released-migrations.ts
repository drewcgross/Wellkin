import { cp, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Database } from "@wellkin/core/server";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { z } from "zod";
import { trainingServer } from "../../server.ts";

/**
 * Migrates `db` up to and including Training's migration `lastTag`, as a deployment released then
 * was, so a test can write what users had before a later migration runs.
 */
export async function migrateAsReleased(db: Database, lastTag: string): Promise<void> {
  const folder = await mkdtemp(join(tmpdir(), "training-migrations-"));
  await cp(trainingServer.migrations, folder, { recursive: true });
  const journalPath = join(folder, "meta", "_journal.json");
  const journal = z
    .looseObject({ entries: z.array(z.looseObject({ tag: z.string() })) })
    .parse(JSON.parse(await readFile(journalPath, "utf8")));
  const last = journal.entries.findIndex(({ tag }) => tag === lastTag);
  journal.entries = journal.entries.slice(0, last + 1);
  await writeFile(journalPath, JSON.stringify(journal));
  await migrate(db, {
    migrationsFolder: folder,
    migrationsSchema: "drizzle",
    migrationsTable: "mod_training_migrations",
  });
}
