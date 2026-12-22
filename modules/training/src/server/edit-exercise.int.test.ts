import { createTestContext } from "@wellkin/core/testing";
import { describe, expect, test } from "vitest";
import { z } from "zod";
import { trainingServer } from "../../server.ts";
import {
  type SeedExercise,
  writeSeedExercises,
  writeSeedVocabulary,
} from "../seed/write-exercises.ts";
import { exerciseOutput, exerciseSummaryOutput } from "./exercise-output.ts";

// Now is 2026-03-01T09:30:00Z. An exercise that already names retired items is seeded, as
// retiring vocabulary is an administrator's and comes later.
const ctx = await createTestContext({ modules: [trainingServer] });
const before = new Date("2026-02-01T08:00:00Z");
const me = await ctx.createUser();
const someoneElse = await ctx.createUser();

const MAT = ctx.ids.next();
const OLD_MAT = ctx.ids.next();
const OLD_BENCH = ctx.ids.next();
const OLD_FAMILY = ctx.ids.next();
const system = {
  id: ctx.ids.next(),
  ownerId: null,
  name: "Push-up",
  activity: "strength",
  equipment: { kind: "none" },
  performanceFields: ["repetitions"],
} satisfies SeedExercise;
const theirs = { ...system, id: ctx.ids.next(), ownerId: someoneElse.id, name: "Archer push-up" };
const keeper = {
  ...system,
  id: ctx.ids.next(),
  ownerId: me.id,
  name: "Old routine stretch",
  familyId: OLD_FAMILY,
  equipment: { kind: "needs", needs: [[OLD_MAT]] },
} satisfies SeedExercise;
await ctx.seed(async (tx) => {
  await writeSeedVocabulary(
    tx,
    "equipment",
    [
      { id: MAT, name: "Mat" },
      { id: OLD_MAT, name: "Old mat", retiredAt: before },
      { id: OLD_BENCH, name: "Old bench", retiredAt: before },
    ],
    before,
  );
  await writeSeedVocabulary(
    tx,
    "family",
    [{ id: OLD_FAMILY, name: "Old family", retiredAt: before }],
    before,
  );
  await writeSeedExercises(tx, [system, theirs, keeper], before);
});

const invoke = (id: string, input: object, userId = me.id) =>
  ctx.dispatcher.invoke(id, input, ctx.as.user(userId));
const names = async (input: object, userId?: string) => {
  const listed = await invoke("modules.training.listExercises", input, userId);
  return listed.ok
    ? z
        .object({ items: z.array(exerciseSummaryOutput) })
        .parse(listed.value)
        .items.map((item) => item.name)
    : listed;
};
async function createMine(name: string) {
  const created = await invoke("modules.training.createExercise", { id: ctx.ids.next(), name });
  if (!created.ok) throw new Error(`Couldn't create ${name}`);
  return exerciseOutput.parse(created.value);
}

/** Edits the exercise that names retired items, needing `equipment`. */
const editKeeper = (equipment: string[][]) =>
  invoke("modules.training.editExercise", {
    id: keeper.id,
    expectedVersion: 1,
    name: "Old routine stretch",
    familyId: OLD_FAMILY,
    equipmentRequirement: { kind: "needs", needs: equipment },
  });

describe("editing an exercise", () => {
  test("replaces its definition and moves its version on", async () => {
    const mine = await createMine("Wall sit");
    expect(
      await invoke("modules.training.editExercise", {
        id: mine.id,
        expectedVersion: 1,
        name: "Wall squat hold",
        description: "Back flat to the wall.",
        performanceFields: ["hold"],
        equipmentRequirement: { kind: "none" },
      }),
    ).toMatchObject({
      ok: true,
      value: {
        name: "Wall squat hold",
        description: "Back flat to the wall.",
        performanceFields: ["hold"],
        equipmentRequirement: { kind: "none" },
        version: 2,
      },
    });
    // A field left out of an edit takes its default.
    expect(
      await invoke("modules.training.editExercise", {
        id: mine.id,
        expectedVersion: 2,
        name: "Wall squat hold",
      }),
    ).toMatchObject({ ok: true, value: { description: null, performanceFields: [], version: 3 } });
  });

  test("a stale version conflicts, changing nothing", async () => {
    const mine = await createMine("Glute bridge");
    await invoke("modules.training.editExercise", {
      id: mine.id,
      expectedVersion: 1,
      name: "Hip bridge",
    });
    expect(
      await invoke("modules.training.editExercise", {
        id: mine.id,
        expectedVersion: 1,
        name: "Bridge",
      }),
    ).toMatchObject({ ok: false, error: { code: "conflict", details: { currentVersion: 2 } } });
    expect(await invoke("modules.training.getExercise", { id: mine.id })).toMatchObject({
      value: { name: "Hip bridge" },
    });
  });

  test("keeps retired items the exercise already names, but never adds one", async () => {
    expect(await editKeeper([[OLD_MAT, OLD_BENCH]])).toMatchObject({
      ok: false,
      error: { details: { violations: [{ field: "equipmentRequirement", rule: "retired" }] } },
    });
    expect(await editKeeper([[OLD_MAT, MAT]])).toMatchObject({
      ok: true,
      value: {
        family: { name: "Old family", retired: true },
        equipmentRequirement: {
          needs: [
            [
              { name: "Old mat", retired: true },
              { name: "Mat", retired: false },
            ],
          ],
        },
      },
    });
  });

  test.each([
    ["a system exercise", system.id],
    ["another user's exercise", theirs.id],
    ["a missing exercise", "019c0000-0000-7000-8000-000000000000"],
  ])("can't edit, retire or restore %s", async (_, id) => {
    for (const [capability, input] of [
      ["editExercise", { name: "Mine now" }],
      ["retireExercise", {}],
      ["restoreExercise", {}],
    ] as const) {
      expect(
        await invoke(`modules.training.${capability}`, { id, expectedVersion: 1, ...input }),
      ).toMatchObject({ ok: false, error: { code: "not_found" } });
    }
  });
});

describe("retiring an exercise", () => {
  test("hides it from the library; its owner finds it under retired, and still by id", async () => {
    const mine = await createMine("Crab walk");
    expect(
      await invoke("modules.training.retireExercise", { id: mine.id, expectedVersion: 1 }),
    ).toMatchObject({ ok: true, value: { retiredAt: "2026-03-01T09:30:00.000Z", version: 2 } });
    expect(await names({})).not.toContain("Crab walk");
    expect(await names({ includeRetired: true })).toContain("Crab walk");
    expect(await invoke("modules.training.getExercise", { id: mine.id })).toMatchObject({
      ok: true,
      value: { name: "Crab walk", retiredAt: "2026-03-01T09:30:00.000Z" },
    });
  });

  test("is never visible to anyone else, retired or not", async () => {
    const mine = await createMine("Duck walk");
    await invoke("modules.training.retireExercise", { id: mine.id, expectedVersion: 1 });
    expect(await names({ includeRetired: true }, someoneElse.id)).not.toContain("Duck walk");
    expect(
      await invoke("modules.training.getExercise", { id: mine.id }, someoneElse.id),
    ).toMatchObject({
      ok: false,
      error: { code: "not_found" },
    });
    expect(
      await invoke(
        "modules.training.restoreExercise",
        { id: mine.id, expectedVersion: 2 },
        someoneElse.id,
      ),
    ).toMatchObject({ ok: false, error: { code: "not_found" } });
  });

  test("restoring brings it back to the library", async () => {
    const mine = await createMine("Bear crawl");
    await invoke("modules.training.retireExercise", { id: mine.id, expectedVersion: 1 });
    expect(
      await invoke("modules.training.restoreExercise", { id: mine.id, expectedVersion: 2 }),
    ).toMatchObject({ ok: true, value: { retiredAt: null, version: 3 } });
    expect(await names({})).toContain("Bear crawl");
    // Restoring again changes nothing.
    expect(
      await invoke("modules.training.restoreExercise", { id: mine.id, expectedVersion: 3 }),
    ).toMatchObject({ ok: true, value: { retiredAt: null, version: 3 } });
  });

  test("a stale version conflicts", async () => {
    const mine = await createMine("Inchworm");
    await invoke("modules.training.editExercise", {
      id: mine.id,
      expectedVersion: 1,
      name: "Inchworm walk",
    });
    expect(
      await invoke("modules.training.retireExercise", { id: mine.id, expectedVersion: 1 }),
    ).toMatchObject({ ok: false, error: { code: "conflict" } });
    expect(await names({})).toContain("Inchworm walk");
  });
});
