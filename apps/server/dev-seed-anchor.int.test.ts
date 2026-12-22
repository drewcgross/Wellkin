import { migrateModules } from "@wellkin/core/server";
import { createTestDatabase } from "@wellkin/core/testing";
import { PersonaKey, seedPersonas } from "@wellkin/dev-seed";
import { describe, expect, test } from "vitest";
import { z } from "zod";
import { serverModules } from "./modules.ts";

// Seeding fresh databases: what a seed writes depends only on its anchor.
const ANCHOR = new Date("2026-03-01T09:30:00Z");
const DAY_MS = 86_400_000;

// Migrating a fresh database and seeding it takes about 4s alone; beside a full `pnpm check` on
// Windows it outlasts the 5s default.
const SEEDS = { timeout: 20_000 };

describe("seedPersonas on a fresh database", () => {
  // Migrates and fully seeds two fresh databases, so it is given longer than a unit of work.
  test("is deterministic for an anchor: two fresh databases get identical rows", async () => {
    const [first, second] = [await createTestDatabase(), await createTestDatabase()];
    for (const { db } of [first, second]) {
      await migrateModules(db, serverModules);
      await seedPersonas(db, { anchor: ANCHOR });
    }

    // Read raw: the rows themselves, timestamps and history included, are what must match.
    // History ids are a sequence, so only the order they give is compared. Measurement definitions
    // are made on migrate, not seeded, so readings are compared by their definition's measurement.
    const rows = async (db: typeof first.db) => ({
      users: (await db.execute("SELECT * FROM core.user ORDER BY id")).rows,
      administratorGrants: (
        await db.execute("SELECT * FROM core.administrator_grant ORDER BY user_id")
      ).rows,
      recordings: (await db.execute("SELECT * FROM mod_biometrics.recording ORDER BY id")).rows,
      readings: (
        await db.execute(
          `SELECT r.*, NULL AS definition_id, d.measurement_id AS definition_measurement
             FROM mod_biometrics.reading r
             JOIN mod_biometrics.measurement_definition d ON d.id = r.definition_id ORDER BY r.id`,
        )
      ).rows,
      history: (
        await db.execute(
          `SELECT entity_id, op, snapshot - 'definition_id' AS snapshot, changed_at,
                  principal_kind, principal_id
             FROM mod_biometrics.reading_history ORDER BY history_id`,
        )
      ).rows,
      recordingHistory: (
        await db.execute(
          `SELECT entity_id, op, snapshot, changed_at, principal_kind, principal_id
             FROM mod_biometrics.recording_history ORDER BY history_id`,
        )
      ).rows,
      goals: (await db.execute("SELECT * FROM mod_goals.goal ORDER BY id")).rows,
      // Only the seed's own: the baseline catalogue's exercises are imported on migrate.
      exercises: (
        await db.execute(
          "SELECT * FROM mod_training.exercise WHERE catalogue_key IS NULL ORDER BY id",
        )
      ).rows,
      versions: (await db.execute("SELECT * FROM sys_content.version ORDER BY id")).rows,
      customizations: (await db.execute("SELECT * FROM sys_content.customization ORDER BY id"))
        .rows,
      liveVersions: (await db.execute("SELECT * FROM sys_content.live_version ORDER BY id")).rows,
      goalHistory: (
        await db.execute(
          `SELECT entity_id, op, snapshot, changed_at, principal_kind, principal_id
             FROM mod_goals.goal_history ORDER BY history_id`,
        )
      ).rows,
    });

    const firstRows = await rows(first.db);
    expect(firstRows.users).toHaveLength(6);
    expect(firstRows.administratorGrants).toHaveLength(1);
    expect(firstRows.readings.length).toBeGreaterThan(500);
    expect(firstRows.goals.length).toBeGreaterThan(0);
    expect(firstRows.goalHistory.length).toBeGreaterThan(firstRows.goals.length);
    expect(firstRows.versions).toHaveLength(4);
    expect(firstRows.liveVersions).toHaveLength(1);
    // The long-history persona's own exercise.
    expect(firstRows.exercises).toHaveLength(1);
    expect(await rows(second.db)).toEqual(firstRows);
  }, 30_000);

  test("a different anchor moves every reading with it", SEEDS, async () => {
    const { db } = await createTestDatabase();
    await migrateModules(db, serverModules);
    const later = new Date(ANCHOR.getTime() + 30 * DAY_MS);
    await seedPersonas(db, { anchor: later, personas: [PersonaKey.Sparse] });

    const { rows } = await db.execute(
      "SELECT max(taken_at) AS latest FROM mod_biometrics.recording",
    );
    const latest = z.object({ latest: z.coerce.date() }).parse(rows[0]).latest;

    expect(latest.getTime()).toBeGreaterThan(ANCHOR.getTime());
    expect(latest.getTime()).toBeLessThanOrEqual(later.getTime());
  });
});
