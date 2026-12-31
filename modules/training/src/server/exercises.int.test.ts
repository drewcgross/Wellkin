import { createTestContext } from "@wellkin/core/testing";
import { describe, expect, test } from "vitest";
import { z } from "zod";
import { trainingServer } from "../../server.ts";
import {
  deleteSeedExercise,
  type SeedExercise,
  writeSeedExercises,
  writeSeedVocabulary,
} from "../seed/write-exercises.ts";

// Now is 2026-03-01T09:30:00Z. Nothing creates exercises through a capability yet, so they are
// arranged with the module's seed writers, as the dev seed does.
const ctx = await createTestContext({ modules: [trainingServer] });
const now = new Date("2026-02-01T08:00:00Z");
const me = await ctx.createUser();
const someoneElse = await ctx.createUser();

const RIG = ctx.ids.next();
const LOOP_BAND = ctx.ids.next();
const SQUATS = ctx.ids.next();
const base = {
  ownerId: null,
  equipment: { kind: "none" },
  performanceFields: ["repetitions"],
} as const;
const exercises = {
  pushUp: {
    ...base,
    id: ctx.ids.next(),
    name: "Push-up",
    alternateNames: ["Press-up"],
    activity: "strength",
  },
  run: {
    ...base,
    id: ctx.ids.next(),
    name: "Run",
    activity: "cardio",
    performanceFields: ["duration", "distance"],
    distanceScale: "long",
  },
  bandPullUp: {
    ...base,
    id: ctx.ids.next(),
    name: "Band-assisted pull-up",
    description: "A pull-up with a band taking part of your weight.",
    instructions: ["Loop the band over the bar.", "Pull up."],
    activity: "strength",
    familyId: SQUATS,
    muscleGroups: { primary: ["lats"], secondary: ["biceps"] },
    equipment: { kind: "needs", needs: [[RIG], [LOOP_BAND, RIG]] },
    performanceFields: ["setting", "assistance", "load", "repetitions"],
    laterality: "unilateral",
    loadBasis: "per_implement",
  },
  retired: { ...base, id: ctx.ids.next(), name: "Air squat", activity: "strength", retiredAt: now },
  deleted: { ...base, id: ctx.ids.next(), name: "Burpee", activity: "cardio" },
  mine: {
    ...base,
    id: ctx.ids.next(),
    ownerId: me.id,
    name: "Deficit push-up",
    activity: null,
    equipment: { kind: "unknown" },
  },
  theirs: {
    ...base,
    id: ctx.ids.next(),
    ownerId: someoneElse.id,
    name: "Archer push-up",
    activity: "strength",
  },
} satisfies Record<string, SeedExercise>;

await ctx.seed(async (tx) => {
  await writeSeedVocabulary(
    tx,
    "equipment",
    [
      { id: RIG, name: "Rig" },
      { id: LOOP_BAND, name: "Loop band" },
    ],
    now,
  );
  await writeSeedVocabulary(tx, "family", [{ id: SQUATS, name: "Pull-up" }], now);
  await writeSeedExercises(tx, Object.values(exercises), now);
  await deleteSeedExercise(tx, exercises.deleted.id, now);
});

const invoke = (id: string, input: object, userId = me.id) =>
  ctx.dispatcher.invoke(id, input, ctx.as.user(userId));
/** The ids this file arranges; every migrate also imports the shipped baseline beside them. */
const OWN = new Set(Object.values(exercises).map(({ id }) => id));
const Listed = z.object({ items: z.array(z.looseObject({ id: z.string(), name: z.string() })) });
/** The user's listing, keeping only this file's exercises, in the order listed. */
const listOwn = async (userId = me.id) => {
  const result = await invoke("modules.training.listExercises", {}, userId);
  if (!result.ok) return result;
  return {
    ok: true,
    value: { items: Listed.parse(result.value).items.filter(({ id }) => OWN.has(id)) },
  };
};
const get = (id: string, userId?: string) => invoke("modules.training.getExercise", { id }, userId);

describe("listing exercises", () => {
  test("lists system exercises and the user's own, by activity in category order, then name", async () => {
    expect(await listOwn()).toMatchObject({
      ok: true,
      value: {
        items: [
          {
            name: "Band-assisted pull-up",
            origin: "system",
            activityCategory: { name: "Strength" },
            family: { id: SQUATS, name: "Pull-up", retired: false },
            muscleGroups: { primary: ["lats"], secondary: ["biceps"] },
            equipmentRequirement: {
              kind: "needs",
              needs: [
                [{ id: RIG, name: "Rig", retired: false }],
                [{ name: "Loop band" }, { name: "Rig" }],
              ],
            },
          },
          {
            name: "Push-up",
            alternateNames: ["Press-up"],
            origin: "system",
            equipmentRequirement: { kind: "none" },
          },
          { name: "Run", activityCategory: { name: "Cardio" } },
          {
            name: "Deficit push-up",
            origin: "private",
            activityCategory: null,
            family: null,
            muscleGroups: { primary: [], secondary: [] },
            equipmentRequirement: { kind: "unknown" },
          },
        ],
      },
    });
  });

  test("each user sees the system exercises and only their own", async () => {
    const theirs = await listOwn();
    const mine = await listOwn(someoneElse.id);
    const names = (result: Awaited<ReturnType<typeof listOwn>>) =>
      Listed.parse(result.ok ? result.value : null).items.map((e) => e.name);

    expect(names(theirs)).not.toContain("Archer push-up");
    expect(names(mine)).toEqual(["Archer push-up", "Band-assisted pull-up", "Push-up", "Run"]);
  });
});

describe("getting an exercise", () => {
  test("gives it in full, performance fields in catalogue order", async () => {
    expect(await get(exercises.bandPullUp.id)).toEqual({
      ok: true,
      value: {
        id: exercises.bandPullUp.id,
        name: "Band-assisted pull-up",
        alternateNames: [],
        origin: "system",
        description: "A pull-up with a band taking part of your weight.",
        instructions: ["Loop the band over the bar.", "Pull up."],
        activityCategory: { id: expect.any(String), name: "Strength", retired: false },
        activityKind: "strength",
        paceBasis: "kilometer-or-mile",
        family: { id: SQUATS, name: "Pull-up", retired: false },
        muscleGroups: { primary: ["lats"], secondary: ["biceps"] },
        equipmentRequirement: {
          kind: "needs",
          needs: [
            [{ id: RIG, name: "Rig", retired: false }],
            [
              { id: LOOP_BAND, name: "Loop band", retired: false },
              { id: RIG, name: "Rig", retired: false },
            ],
          ],
        },
        performanceFields: ["repetitions", "load", "assistance", "setting"],
        laterality: "unilateral",
        loadBasis: "per_implement",
        distanceScale: null,
        retiredAt: null,
        version: 1,
        images: [],
        createdAt: "2026-02-01T08:00:00.000Z",
        updatedAt: "2026-02-01T08:00:00.000Z",
      },
    });
  });

  test("gives a distance exercise's scale", async () => {
    expect(await get(exercises.run.id)).toMatchObject({
      ok: true,
      value: { performanceFields: ["duration", "distance"], distanceScale: "long" },
    });
  });

  test("still gives a retired exercise, marked retired", async () => {
    expect(await get(exercises.retired.id)).toMatchObject({
      ok: true,
      value: { name: "Air squat", retiredAt: "2026-02-01T08:00:00.000Z" },
    });
  });

  test("gives the user's own exercise", async () => {
    expect(await get(exercises.mine.id)).toMatchObject({
      ok: true,
      value: { origin: "private", activityCategory: null, family: null },
    });
  });

  test("another user's exercise, a deleted one and a missing one are all not found", async () => {
    for (const id of [exercises.theirs.id, exercises.deleted.id, ctx.ids.next()]) {
      expect(await get(id)).toMatchObject({ ok: false, error: { code: "not_found" } });
    }
  });
});

test("unregistering Training keeps its exercises: re-registered, they are all still there", async () => {
  const dark = ctx.registering([]);
  expect(
    await dark.dispatcher.invoke("modules.training.listExercises", {}, ctx.as.user(me.id)),
  ).toMatchObject({ ok: false, error: { code: "unavailable" } });

  const back = ctx.registering([trainingServer]);
  expect(
    await back.dispatcher.invoke(
      "modules.training.getExercise",
      { id: exercises.mine.id },
      ctx.as.user(me.id),
    ),
  ).toMatchObject({ ok: true, value: { name: "Deficit push-up" } });
});
