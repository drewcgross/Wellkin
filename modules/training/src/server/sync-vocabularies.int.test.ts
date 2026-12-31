import { migrateModules } from "@wellkin/core/server";
import { createTestContext } from "@wellkin/core/testing";
import { asc } from "drizzle-orm";
import { describe, expect, test } from "vitest";
import { trainingServer } from "../../server.ts";
import { MUSCLE_GROUPS } from "../vocabulary/muscle-groups.ts";
import { PERFORMANCE_FIELDS } from "../vocabulary/performance-fields.ts";
import { muscleGroup, performanceField } from "./schema.ts";
import { syncVocabularies } from "./sync-vocabularies.ts";

// The code vocabularies have no capability of their own, so these tests read their tables
// directly: they are the sync's only observable outcome.
const ctx = await createTestContext({ modules: [trainingServer] });

const storedGroups = () => ctx.db.select().from(muscleGroup).orderBy(asc(muscleGroup.id));
const storedFields = () => ctx.db.select().from(performanceField).orderBy(asc(performanceField.id));

const GROUP_IDS = [
  "abdominals",
  "abductors",
  "adductors",
  "biceps",
  "calves",
  "chest",
  "forearms",
  "glutes",
  "hamstrings",
  "hip-flexors",
  "lats",
  "lower-back",
  "neck",
  "obliques",
  "quadriceps",
  "shoulders",
  "traps",
  "triceps",
  "upper-back",
];
const FIELDS = [
  { id: "assistance", valueType: "quantity", canonicalUnit: "kg", retired: false },
  { id: "distance", valueType: "quantity", canonicalUnit: "m", retired: false },
  { id: "duration", valueType: "quantity", canonicalUnit: "ms", retired: false },
  { id: "hold", valueType: "quantity", canonicalUnit: "ms", retired: false },
  { id: "load", valueType: "quantity", canonicalUnit: "kg", retired: false },
  { id: "repetitions", valueType: "quantity", canonicalUnit: "count", retired: false },
  { id: "reps-in-reserve", valueType: "scale", canonicalUnit: "scale:0-10", retired: false },
  { id: "setting", valueType: "text", canonicalUnit: null, retired: false },
];

describe("syncing the code vocabularies on migrate", () => {
  test("stores the 19 muscle groups and 8 performance fields once, however often it runs", async () => {
    await migrateModules(ctx.db, [trainingServer]);
    await migrateModules(ctx.db, [trainingServer]);

    expect(await storedGroups()).toEqual(GROUP_IDS.map((id) => ({ id, retired: false })));
    expect(await storedFields()).toEqual(FIELDS);
  });

  test("marks a group or field retired once the code does, and back when it no longer does", async () => {
    const retire = { retired: true };
    await syncVocabularies(ctx.db, {
      muscleGroups: MUSCLE_GROUPS.map((g) => (g.id === "neck" ? { ...g, ...retire } : g)),
      performanceFields: PERFORMANCE_FIELDS.map((f) =>
        f.id === "setting" ? { ...f, ...retire } : f,
      ),
    });

    expect(await storedGroups()).toContainEqual({ id: "neck", retired: true });
    expect(await storedFields()).toContainEqual({ ...FIELDS[7], retired: true });

    await syncVocabularies(ctx.db, {
      muscleGroups: MUSCLE_GROUPS,
      performanceFields: PERFORMANCE_FIELDS,
    });
    expect(await storedGroups()).toContainEqual({ id: "neck", retired: false });
  });

  test("never deletes a group or field the code no longer has", async () => {
    await syncVocabularies(ctx.db, { muscleGroups: [], performanceFields: [] });

    expect(await storedGroups()).toHaveLength(19);
    expect(await storedFields()).toHaveLength(8);
  });

  test("fails loudly when a field's canonical unit changed, and stores nothing", async () => {
    await expect(
      syncVocabularies(ctx.db, {
        muscleGroups: [
          { id: "wrists", name: "Wrists", side: "front", region: "upper", retired: false },
        ],
        performanceFields: PERFORMANCE_FIELDS.map((f) =>
          f.id === "load" ? { ...f, canonicalUnit: "lb" } : f,
        ),
      }),
    ).rejects.toThrow("Performance field load is stored in kg but the catalogue says lb");

    expect(await storedGroups()).toHaveLength(19);
  });

  test("fails loudly when a field's value type changed", async () => {
    await expect(
      syncVocabularies(ctx.db, {
        muscleGroups: MUSCLE_GROUPS,
        performanceFields: [
          {
            id: "setting",
            name: "Setting",
            retired: false,
            valueType: "quantity",
            canonicalUnit: "count",
            whole: true,
            limits: { min: 0, max: 9 },
            display: { dimension: "count", precision: { count: 1 } },
          },
        ],
      }),
    ).rejects.toThrow(
      "Performance field setting is stored as text but the catalogue says quantity",
    );
  });
});
