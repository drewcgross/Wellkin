import { sql } from "drizzle-orm";
import { describe, expect, test } from "vitest";
import { createTestDatabase, fixedClock, sequentialIds } from "../../testing.ts";
import { runSeed } from "../seed/seed-run.ts";
import { UnitSystem } from "./user.ts";
import { findUserById, insertUser } from "./user-store.ts";

const database = await createTestDatabase();

describe("core user", () => {
  test("a migrated database stores a user and reads it back", async () => {
    const clock = fixedClock(new Date("2026-03-01T09:30:00Z"));
    const ids = sequentialIds(clock);

    const { value: id } = await runSeed(database.db, ids, clock, (tx) =>
      insertUser(
        tx,
        { clock, ids },
        { displayName: "Aroha", unitSystem: UnitSystem.Imperial, timeZone: "Pacific/Auckland" },
      ),
    );

    expect(await findUserById(database.db, id)).toEqual({
      id,
      displayName: "Aroha",
      unitSystem: "imperial",
      timeZone: "Pacific/Auckland",
      dateFormat: "month-first",
      timeFormat: "12h",
      firstDayOfWeek: "monday",
      version: 1,
      createdAt: new Date("2026-03-01T09:30:00Z"),
      updatedAt: new Date("2026-03-01T09:30:00Z"),
    });
  });

  test("a user that was never stored reads back as null", async () => {
    expect(await findUserById(database.db, "019ca8bb-b5c0-7fff-8fff-ffffffffffff")).toBeNull();
  });

  test("a change made outside a capability or seed run is refused, so history is attributed", async () => {
    const clock = fixedClock(new Date("2026-03-01T09:30:00Z"));

    const insert = insertUser(
      database.db,
      { clock, ids: sequentialIds(clock) },
      { displayName: "Anonymous", unitSystem: UnitSystem.Metric, timeZone: "UTC" },
    );

    await expect(insert).rejects.toMatchObject({
      cause: { message: expect.stringContaining("has no principal") },
    });
  });

  test("the database rejects a unit system outside metric and imperial", async () => {
    // Raw SQL: the typed insert cannot express an invalid unit system.
    const insert = database.db.execute(sql`
      INSERT INTO core.user (id, display_name, unit_system, time_zone, created_at, updated_at)
      VALUES ('019ca8bb-b5c0-7000-8000-00000000abcd', 'Typo', 'furlongs', 'UTC', now(), now())
    `);
    await expect(insert).rejects.toMatchObject({ cause: { constraint: "user_unit_system_check" } });
  });
});
