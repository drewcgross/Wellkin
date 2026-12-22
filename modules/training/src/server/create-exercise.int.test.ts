import { createTestContext } from "@wellkin/core/testing";
import { describe, expect, test } from "vitest";
import { z } from "zod";
import { trainingServer } from "../../server.ts";
import { BASELINE } from "../baseline/catalogue.ts";
import { writeSeedVocabulary } from "../seed/write-exercises.ts";
import { exerciseOutput, exerciseSummaryOutput, vocabularyItemOutput } from "./exercise-output.ts";
import { baselineId } from "./import-baseline.ts";

// Now is 2026-03-01T09:30:00Z. Equipment and families are an administrator's, so they are
// seeded; activity categories come with the baseline.
const ctx = await createTestContext({ modules: [trainingServer] });
const now = new Date("2026-02-01T08:00:00Z");
const me = await ctx.createUser();
const someoneElse = await ctx.createUser();

const TRAP_BAR = ctx.ids.next();
const LOOP_BAND = ctx.ids.next();
const RIG = ctx.ids.next();
const ROPE = ctx.ids.next();
const OLD_MAT = ctx.ids.next();
const PULL_UPS = ctx.ids.next();
const OLD_FAMILY = ctx.ids.next();
await ctx.seed(async (tx) => {
  await writeSeedVocabulary(
    tx,
    "equipment",
    [
      { id: TRAP_BAR, name: "Trap bar" },
      { id: LOOP_BAND, name: "Loop band" },
      { id: RIG, name: "Rig" },
      { id: ROPE, name: "Jump rope" },
      { id: OLD_MAT, name: "Old mat", retiredAt: now },
    ],
    now,
  );
  await writeSeedVocabulary(
    tx,
    "family",
    [
      { id: PULL_UPS, name: "Pull-up" },
      { id: OLD_FAMILY, name: "Old family", retiredAt: now },
    ],
    now,
  );
});

const invoke = (id: string, input: object, userId = me.id) =>
  ctx.dispatcher.invoke(id, input, ctx.as.user(userId));
const create = (input: object, userId?: string) =>
  invoke("modules.training.createExercise", { id: ctx.ids.next(), ...input }, userId);

const choices = await invoke("modules.training.getExerciseChoices", {});
if (!choices.ok) throw new Error("getExerciseChoices failed");
const { activityCategories } = z
  .object({ activityCategories: z.array(vocabularyItemOutput) })
  .parse(choices.value);
const activity = (name: string) => {
  const found = activityCategories.find((item) => item.name === name);
  if (!found) throw new Error(`No activity ${name}`);
  return found.id;
};

/** What this file arranges; every migrate also imports the shipped baseline's vocabularies. */
const OWN = new Set([TRAP_BAR, LOOP_BAND, RIG, ROPE, OLD_MAT, PULL_UPS, OLD_FAMILY]);
const SHIPPED_FAMILIES = BASELINE.families.map(({ key }) => baselineId("family", key));

describe("the choices an exercise is defined from", () => {
  test("are the current activity categories in their order, families by name, never retired ones", async () => {
    const { families } = z.object({ families: z.array(vocabularyItemOutput) }).parse(choices.value);
    expect(activityCategories).toEqual(
      ["Strength", "Cardio", "Mobility", "Balance", "Sport", "Martial arts"].map((name) => ({
        id: expect.any(String),
        name,
        retired: false,
      })),
    );
    expect(families.filter(({ id }) => OWN.has(id))).toEqual([
      { id: PULL_UPS, name: "Pull-up", retired: false },
    ]);
    expect(families.map(({ id }) => id)).toEqual(expect.arrayContaining(SHIPPED_FAMILIES));
    // The equipment is listEquipment's, the same as Your equipment offers.
    const listed = await invoke("modules.training.listEquipment", {});
    const { items } = z
      .object({ items: z.array(vocabularyItemOutput) })
      .parse(listed.ok ? listed.value : null);
    expect(items.filter(({ id }) => OWN.has(id))).toEqual([
      { id: ROPE, name: "Jump rope", retired: false },
      { id: LOOP_BAND, name: "Loop band", retired: false },
      { id: RIG, name: "Rig", retired: false },
      { id: TRAP_BAR, name: "Trap bar", retired: false },
    ]);
  });
});

describe("creating an exercise", () => {
  test("needs only a name: the rest starts unknown or empty, and only its owner sees it", async () => {
    const created = await create({ name: "  Wall sit  " });
    expect(created).toMatchObject({
      ok: true,
      value: {
        name: "Wall sit",
        origin: "private",
        alternateNames: [],
        description: null,
        instructions: [],
        activityCategory: null,
        family: null,
        muscleGroups: { primary: [], secondary: [] },
        equipmentRequirement: { kind: "unknown" },
        performanceFields: [],
        laterality: "bilateral",
        loadBasis: null,
        distanceScale: null,
        retiredAt: null,
        version: 1,
        createdAt: "2026-03-01T09:30:00.000Z",
      },
    });
    if (!created.ok) return;
    const { id } = exerciseOutput.parse(created.value);
    const listed = await invoke("modules.training.listExercises", {});
    expect(
      listed.ok &&
        z
          .object({ items: z.array(exerciseSummaryOutput) })
          .parse(listed.value)
          .items.map((item) => item.name),
    ).toContain("Wall sit");
    expect(await invoke("modules.training.getExercise", { id }, someoneElse.id)).toMatchObject({
      ok: false,
      error: { code: "not_found" },
    });
  });

  // The five acceptance examples: none needs sets and repetitions to stand in for what it records.
  test.each([
    {
      example: "a loaded strength movement",
      input: {
        name: "Barbell back squat",
        activityCategoryId: "Strength",
        muscleGroups: { primary: ["quadriceps", "glutes"], secondary: ["lower-back"] },
        equipmentRequirement: { kind: "needs", needs: [[TRAP_BAR]] },
        performanceFields: ["load", "repetitions", "reps-in-reserve"],
      },
    },
    {
      example: "a band-assisted movement",
      input: {
        name: "Band-assisted pull-up",
        activityCategoryId: "Strength",
        familyId: PULL_UPS,
        equipmentRequirement: { kind: "needs", needs: [[RIG], [LOOP_BAND]] },
        performanceFields: ["assistance", "setting", "repetitions"],
      },
    },
    {
      example: "a timed hold",
      input: {
        name: "Side plank",
        activityCategoryId: "Strength",
        equipmentRequirement: { kind: "none" },
        performanceFields: ["hold"],
        laterality: "unilateral",
      },
    },
    {
      example: "a distance activity",
      input: {
        name: "Rowing",
        activityCategoryId: "Cardio",
        performanceFields: ["distance", "duration"],
        distanceScale: "short",
      },
    },
    {
      example: "a recreational activity",
      input: { name: "Pickleball", activityCategoryId: "Sport", performanceFields: ["duration"] },
    },
  ])("defines $example as it is recorded", async ({ input }) => {
    const created = await create({
      ...input,
      activityCategoryId: activity(input.activityCategoryId),
    });
    expect(created).toMatchObject({
      ok: true,
      value: {
        name: input.name,
        activityCategory: { name: input.activityCategoryId },
        // Shown in catalogue order, whatever order they were chosen in.
        performanceFields: [
          "repetitions",
          "load",
          "assistance",
          "setting",
          "hold",
          "duration",
          "distance",
          "reps-in-reserve",
        ].filter((field) => input.performanceFields.includes(field)),
      },
    });
  });

  test("keeps every field it is given, needs as equipment alternatives", async () => {
    expect(
      await create({
        name: "Dumbbell lunge",
        alternateNames: ["Walking lunge", "  "],
        description: "A step forward into a lunge,\nholding a weight in each hand.",
        instructions: ["Step forward.", "", "Lower the back knee."],
        familyId: PULL_UPS,
        equipmentRequirement: { kind: "needs", needs: [[TRAP_BAR, ROPE], [RIG]] },
        performanceFields: ["distance", "load"],
        laterality: "alternating",
        loadBasis: "per_implement",
      }),
    ).toMatchObject({
      ok: true,
      value: {
        alternateNames: ["Walking lunge"],
        description: "A step forward into a lunge,\nholding a weight in each hand.",
        instructions: ["Step forward.", "Lower the back knee."],
        family: { name: "Pull-up" },
        equipmentRequirement: {
          kind: "needs",
          needs: [[{ name: "Trap bar" }, { name: "Jump rope" }], [{ name: "Rig" }]],
        },
        performanceFields: ["load", "distance"],
        laterality: "alternating",
        loadBasis: "per_implement",
        // A distance is shown in km or mi unless the exercise says short.
        distanceScale: "long",
      },
    });
  });

  test.each([
    ["load, no basis given", { performanceFields: ["load"] }, "total"],
    ["load, a null basis", { performanceFields: ["load"], loadBasis: null }, "total"],
    ["no load, a null basis", { performanceFields: ["repetitions"], loadBasis: null }, null],
  ])(
    "counts a load as a total unless it says otherwise, and no load as none: %s",
    async (_, given, loadBasis) => {
      expect(await create({ name: "Goblet squat", ...given })).toMatchObject({
        ok: true,
        value: { loadBasis },
      });
    },
  );

  test.each([
    ["a blank name", { name: "   " }, "name", "required"],
    [
      "a muscle group both primary and secondary",
      { muscleGroups: { primary: ["chest"], secondary: ["chest"] } },
      "muscleGroups",
      "both",
    ],
    [
      "an unknown muscle group",
      { muscleGroups: { primary: ["wings"], secondary: [] } },
      "muscleGroups",
      "unknown",
    ],
    [
      "an unknown performance field",
      { performanceFields: ["speed"] },
      "performanceFields",
      "unknown",
    ],
    [
      "an item in two needs",
      { equipmentRequirement: { kind: "needs", needs: [[RIG], [LOOP_BAND, RIG]] } },
      "equipmentRequirement",
      "repeated",
    ],
    [
      "a load basis without load",
      { performanceFields: ["repetitions"], loadBasis: "per_implement" },
      "loadBasis",
      "without_load",
    ],
    [
      "a total load basis without load",
      { performanceFields: ["repetitions"], loadBasis: "total" },
      "loadBasis",
      "without_load",
    ],
    [
      "a distance scale without distance",
      { distanceScale: "short" },
      "distanceScale",
      "without_distance",
    ],
    ["an unknown activity", { activityCategoryId: RIG }, "activityCategoryId", "unknown"],
    ["a retired family", { familyId: OLD_FAMILY }, "familyId", "retired"],
    [
      "retired equipment",
      { equipmentRequirement: { kind: "needs", needs: [[OLD_MAT]] } },
      "equipmentRequirement",
      "retired",
    ],
    [
      "unknown equipment",
      { equipmentRequirement: { kind: "needs", needs: [[PULL_UPS]] } },
      "equipmentRequirement",
      "unknown",
    ],
  ])("refuses %s, creating nothing", async (_, overrides, field, rule) => {
    const id = ctx.ids.next();
    expect(
      await invoke("modules.training.createExercise", { id, name: "Mystery", ...overrides }),
    ).toMatchObject({
      ok: false,
      error: { code: "rule_violation", details: { violations: [{ field, rule }] } },
    });
    expect(await invoke("modules.training.getExercise", { id })).toMatchObject({
      ok: false,
      error: { code: "not_found" },
    });
  });

  test("a retry with the same id and input creates it once; different input conflicts", async () => {
    const input = { id: ctx.ids.next(), name: "Bear crawl", performanceFields: ["distance"] };
    const first = await invoke("modules.training.createExercise", input);
    expect(first).toMatchObject({ ok: true, meta: { outcome: "created" } });
    expect(await invoke("modules.training.createExercise", input)).toEqual({
      ...first,
      meta: { outcome: "replayed" },
    });
    expect(
      await invoke("modules.training.createExercise", { ...input, name: "Crab walk" }),
    ).toMatchObject({ ok: false, error: { code: "conflict" } });
    expect(await invoke("modules.training.createExercise", input, someoneElse.id)).toMatchObject({
      ok: false,
      error: { code: "not_found" },
    });
  });
});
