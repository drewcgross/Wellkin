import { cp, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { migrateModules } from "@wellkin/core/server";
import { createTestContext } from "@wellkin/core/testing";
import { sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { describe, expect, test } from "vitest";
import { z } from "zod";
import { trainingServer } from "../../server.ts";

// A database Training was released into before load basis followed load (migrations 0000-0006),
// holding exercises given total by default, is then migrated to the current schema (#284).
const ctx = await createTestContext();

/** The module's migrations up to and including `lastTag`, as a released deployment had them. */
async function releasedMigrations(lastTag: string): Promise<string> {
  const folder = await mkdtemp(join(tmpdir(), "training-migrations-"));
  await cp(trainingServer.migrations, folder, { recursive: true });
  const journalPath = join(folder, "meta", "_journal.json");
  const journal = z
    .looseObject({ entries: z.array(z.looseObject({ tag: z.string() })) })
    .parse(JSON.parse(await readFile(journalPath, "utf8")));
  const last = journal.entries.findIndex(({ tag }) => tag === lastTag);
  journal.entries = journal.entries.slice(0, last + 1);
  await writeFile(journalPath, JSON.stringify(journal));
  return folder;
}

await migrate(ctx.db, {
  migrationsFolder: await releasedMigrations("0006_exercise_image"),
  migrationsSchema: "drizzle",
  migrationsTable: "mod_training_migrations",
});
const user = await ctx.createUser();
const activity = ctx.ids.next();
const ids = { stretch: ctx.ids.next(), running: ctx.ids.next(), lunge: ctx.ids.next() };
const written = "2026-02-01T08:00:00Z";
await ctx.db.transaction(async (tx) => {
  await tx.execute(sql`
    SELECT
      set_config('wellkin.principal_kind', 'system', true),
      set_config('wellkin.principal_id', 'test', true),
      set_config('wellkin.invocation_id', ${ctx.ids.next()}, true),
      set_config('wellkin.correlation_id', ${ctx.ids.next()}, true),
      set_config('wellkin.now', ${written}, true)
  `);
  await tx.execute(sql`
    INSERT INTO mod_training.activity_category (id, name, position, created_at, updated_at)
    VALUES (${activity}, 'Mobility', 99, ${written}, ${written})
  `);
  await tx.execute(sql`
    INSERT INTO mod_training.exercise
      (id, owner_id, name, alternate_names, instructions, activity_category_id,
       primary_muscle_groups, secondary_muscle_groups, equipment_requirement, performance_fields,
       laterality, load_basis, distance_scale, version, created_at, updated_at)
    VALUES
      (${ids.stretch}, ${user.id}, 'Hamstring stretch', '{}', '{}', NULL, '{}', '{}', 'unknown',
       '{hold}', 'unilateral', 'total', NULL, 2, ${written}, ${written}),
      (${ids.running}, NULL, 'Running', '{}', '{}', ${activity}, '{}', '{}', 'none',
       '{duration,distance}', 'bilateral', 'total', 'long', 1, ${written}, ${written}),
      (${ids.lunge}, ${user.id}, 'Dumbbell lunge', '{}', '{}', NULL, '{}', '{}', 'unknown',
       '{repetitions,load}', 'alternating', 'per_implement', NULL, 1, ${written}, ${written})
  `);
});
await migrateModules(ctx.db, [trainingServer]);
const { dispatcher } = ctx.registering([trainingServer]);
const as = ctx.as.user(user.id);
const get = (id: string) => dispatcher.invoke("modules.training.getExercise", { id }, as);
/** `id` as it was before the migration ran. */
const asOf = (id: string) =>
  dispatcher.invoke("modules.training.getExerciseAsOf", { id, at: "2026-02-02T08:00:00Z" }, as);

describe("migrating load basis to follow load", () => {
  test("gives exercises without load, system ones included, no load basis, as a new version", async () => {
    expect(await get(ids.stretch)).toMatchObject({
      ok: true,
      value: { loadBasis: null, version: 3 },
    });
    expect(await get(ids.running)).toMatchObject({
      ok: true,
      value: { loadBasis: null, version: 2 },
    });
  });

  test("attributes the migration's changes in history to the migration", async () => {
    // History has no read capability in v1: the table is the pattern's only observable outcome.
    const { rows } = await ctx.db.execute(sql`
      SELECT op, principal_kind, principal_id FROM mod_training.exercise_history
      WHERE entity_id = ${ids.running} ORDER BY history_id
    `);

    expect(rows).toEqual([
      { op: "insert", principal_kind: "system", principal_id: "test" },
      {
        op: "update",
        principal_kind: "system",
        principal_id: "migration:mod_training/0007_load_basis_with_load",
      },
    ]);
  });

  test("keeps the load basis of an exercise with load", async () => {
    expect(await get(ids.lunge)).toMatchObject({
      ok: true,
      value: { loadBasis: "per_implement", version: 1 },
    });
  });

  test("reads an exercise as of before the migration with no load basis without load", async () => {
    expect(await asOf(ids.stretch)).toMatchObject({
      ok: true,
      value: { loadBasis: null, version: 2 },
    });
    expect(await asOf(ids.lunge)).toMatchObject({
      ok: true,
      value: { loadBasis: "per_implement" },
    });
  });
});
