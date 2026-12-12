import { migrateModules } from "@wellkin/core/server";
import { createTestContext } from "@wellkin/core/testing";
import { asc } from "drizzle-orm";
import { describe, expect, test } from "vitest";
import { biometricsServer } from "../../server.ts";
import { measure } from "./schema.ts";
import { syncMeasures } from "./sync-measures.ts";

// The lookup table has no capability of its own yet (readings will reference it), so these tests
// read it directly: it is the sync's only observable outcome.
const ctx = await createTestContext({ modules: [biometricsServer] });

const storedMeasures = () => ctx.db.select().from(measure).orderBy(asc(measure.id));

const CATALOGUE_ROWS = [
  { id: "body-fat", canonicalUnit: "percent" },
  { id: "waist", canonicalUnit: "cm" },
  { id: "weight", canonicalUnit: "kg" },
];

describe("syncing the measure catalogue on migrate", () => {
  test("stores each catalogue measure's id and canonical unit once, however often it runs", async () => {
    await migrateModules(ctx.db, [biometricsServer]);
    await migrateModules(ctx.db, [biometricsServer]);

    expect(await storedMeasures()).toEqual(CATALOGUE_ROWS);
  });

  test("fails loudly when a measure's canonical unit changed, and stores nothing", async () => {
    await expect(
      syncMeasures(ctx.db, [
        { id: "height", canonicalUnit: "cm" },
        { id: "weight", canonicalUnit: "lb" },
      ]),
    ).rejects.toThrow("Measure weight is stored in kg but the catalogue says lb");

    expect(await storedMeasures()).toEqual(CATALOGUE_ROWS);
  });

  test("never deletes a measure the catalogue no longer has", async () => {
    await syncMeasures(ctx.db, [{ id: "weight", canonicalUnit: "kg" }]);

    expect(await storedMeasures()).toEqual(CATALOGUE_ROWS);
  });
});
