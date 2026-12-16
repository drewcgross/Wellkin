import { cp, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { migrateModules, type Transaction } from "@wellkin/core/server";
import { createTestContext } from "@wellkin/core/testing";
import { sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { describe, expect, test } from "vitest";
import { z } from "zod";
import { biometricsServer } from "../../server.ts";

// A database Biometrics was released into before recordings existed (migrations 0000-0001), holding
// readings, is then migrated to the current schema.
const ctx = await createTestContext();

/** The module's migrations up to and including `lastTag`, as a released deployment had them. */
async function releasedMigrations(lastTag: string): Promise<string> {
  const folder = await mkdtemp(join(tmpdir(), "biometrics-migrations-"));
  await cp(biometricsServer.migrations, folder, { recursive: true });
  const journalPath = join(folder, "meta", "_journal.json");
  const journal = z
    .looseObject({ entries: z.array(z.looseObject({ tag: z.string() })) })
    .parse(JSON.parse(await readFile(journalPath, "utf8")));
  const last = journal.entries.findIndex(({ tag }) => tag === lastTag);
  journal.entries = journal.entries.slice(0, last + 1);
  await writeFile(journalPath, JSON.stringify(journal));
  return folder;
}

/** Runs `work` attributed to a system principal, as a write outside any capability must be. */
async function asSystem(work: (tx: Transaction) => Promise<void>) {
  await ctx.db.transaction(async (tx) => {
    await tx.execute(sql`
      SELECT
        set_config('wellkin.principal_kind', 'system', true),
        set_config('wellkin.principal_id', 'test', true),
        set_config('wellkin.invocation_id', ${ctx.ids.next()}, true),
        set_config('wellkin.correlation_id', ${ctx.ids.next()}, true),
        set_config('wellkin.now', ${ctx.clock.now().toISOString()}, true)
    `);
    await work(tx);
  });
}

await migrate(ctx.db, {
  migrationsFolder: await releasedMigrations("0001_reading"),
  migrationsSchema: "drizzle",
  migrationsTable: "mod_biometrics_migrations",
});
const user = await ctx.createUser();
const ids = { live: ctx.ids.next(), corrected: ctx.ids.next(), deleted: ctx.ids.next() };
await asSystem(async (tx) => {
  await tx.execute(sql`
    INSERT INTO mod_biometrics.measure (id, canonical_unit) VALUES ('weight', 'kg'), ('waist', 'cm')
  `);
  await tx.execute(sql`
    INSERT INTO mod_biometrics.reading
      (id, user_id, measure_id, value, entered_value, entered_unit, taken_at, note, version,
       created_at, updated_at, deleted_at)
    VALUES
      (${ids.live}, ${user.id}, 'weight', 81.6466266, 180, 'lb', '2026-02-27T07:00:00Z', 'Fasted', 1,
       '2026-02-27T07:05:00Z', '2026-02-27T07:05:00Z', NULL),
      (${ids.corrected}, ${user.id}, 'weight', 82, 82, 'kg', '2026-02-28T07:00:00Z', NULL, 2,
       '2026-02-28T07:05:00Z', '2026-02-28T09:00:00Z', NULL),
      (${ids.deleted}, ${user.id}, 'waist', 90, 90, 'cm', '2026-02-26T07:00:00Z', 'Oops', 2,
       '2026-02-26T07:05:00Z', '2026-02-26T08:00:00Z', '2026-02-26T08:00:00Z')
  `);
});
await migrateModules(ctx.db, [biometricsServer]);
const { dispatcher } = ctx.registering([biometricsServer]);
const as = ctx.as.user(user.id);

describe("migrating readings to recordings and measurement definitions", () => {
  test("keeps every reading's value, entered value, time, note and version, each in its own recording", async () => {
    const result = await dispatcher.invoke(
      "modules.biometrics.listReadings",
      { measurement: "weight" },
      as,
    );

    expect(result).toMatchObject({
      ok: true,
      value: {
        items: [
          {
            id: ids.corrected,
            recording: { id: ids.corrected, version: 1 },
            value: { value: 82, unit: "kg" },
            takenAt: "2026-02-28T07:00:00.000Z",
            note: null,
            version: 2,
            updatedAt: "2026-02-28T09:00:00.000Z",
          },
          {
            id: ids.live,
            recording: { id: ids.live, version: 1 },
            value: { value: 81.6466266, unit: "kg" },
            takenAt: "2026-02-27T07:00:00.000Z",
            note: "Fasted",
            version: 1,
          },
        ],
      },
    });
  });

  test("puts each measurement's readings under its one current definition, which its metric values use", async () => {
    const listed = await dispatcher.invoke(
      "modules.biometrics.listReadings",
      { measurement: "weight" },
      as,
    );
    const values = await dispatcher.invoke(
      "modules.biometrics.metricValues",
      { metricId: "modules.biometrics.weight" },
      as,
    );

    const { items } = z
      .object({ items: z.array(z.object({ definition: z.string() })) })
      .parse(listed.ok ? listed.value : null);
    expect(new Set(items.map(({ definition }) => definition)).size).toBe(1);
    expect(values).toMatchObject({
      ok: true,
      value: [{ value: { value: 81.6466266 } }, { value: { value: 82 } }],
    });
  });

  test("deletes the recording of a deleted reading with it", async () => {
    const waist = await dispatcher.invoke(
      "modules.biometrics.listReadings",
      { measurement: "waist" },
      as,
    );
    const correct = await dispatcher.invoke(
      "modules.biometrics.editRecording",
      { id: ids.deleted, note: "Back", expectedVersion: 1 },
      as,
    );

    expect(waist).toMatchObject({ ok: true, value: { items: [] } });
    expect(correct).toMatchObject({ ok: false, error: { code: "not_found" } });
  });

  test("leaves migrated recordings correctable", async () => {
    const correct = await dispatcher.invoke(
      "modules.biometrics.editRecording",
      { id: ids.live, note: "Corrected", expectedVersion: 1 },
      as,
    );

    expect(correct).toMatchObject({ ok: true, value: { note: "Corrected", version: 2 } });
  });

  test("attributes the migration's changes in history to the migration", async () => {
    // History has no read capability in v1: the table is the pattern's only observable outcome.
    const { rows } = await ctx.db.execute(sql`
      SELECT op, principal_kind, principal_id FROM mod_biometrics.recording_history
      WHERE entity_id = ${ids.corrected}
    `);

    expect(rows).toEqual([
      {
        op: "insert",
        principal_kind: "system",
        principal_id: "migration:mod_biometrics/0002_recording",
      },
    ]);
  });
});
