import { expect, test } from "vitest";
import { createTestDatabase, fixedClock, sequentialIds } from "../../testing.ts";
import { runSeed } from "../seed/seed-run.ts";
import { findUserById, insertUser } from "../user/user-store.ts";
import { UnitSystem } from "../user/user.ts";
import { migrateCore } from "./database.ts";

const database = await createTestDatabase();

test("re-running core migrations on a migrated database changes nothing", async () => {
  const clock = fixedClock(new Date("2026-03-01T09:30:00Z"));
  const ids = sequentialIds(clock);
  const { value: id } = await runSeed(database.db, ids, clock, (tx) =>
    insertUser(
      tx,
      { clock, ids },
      { displayName: "Sam", unitSystem: UnitSystem.Metric, timeZone: "Europe/London" },
    ),
  );

  await migrateCore(database.db);
  await migrateCore(database.db);

  expect(await findUserById(database.db, id)).toMatchObject({ id, displayName: "Sam" });
});
