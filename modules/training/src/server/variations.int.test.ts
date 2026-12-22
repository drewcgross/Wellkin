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

// Exercises are arranged with the module's seed writers, as the dev seed does.
const ctx = await createTestContext({ modules: [trainingServer] });
const now = new Date("2026-02-01T08:00:00Z");
const me = await ctx.createUser();
const someoneElse = await ctx.createUser();

const PUSH_UPS = ctx.ids.next();
const SQUATS = ctx.ids.next();
const BOX = ctx.ids.next();
const pushUp = (name: string, more: Partial<SeedExercise> = {}): SeedExercise => ({
  id: ctx.ids.next(),
  ownerId: null,
  name,
  activity: "strength",
  familyId: PUSH_UPS,
  equipment: { kind: "none" },
  performanceFields: ["repetitions"],
  ...more,
});
const exercises = {
  pushUp: pushUp("Push-up", { muscleGroups: { primary: ["chest"], secondary: ["triceps"] } }),
  incline: pushUp("Incline push-up", {
    equipment: { kind: "needs", needs: [[BOX]] },
    muscleGroups: { primary: ["chest", "shoulders"], secondary: [] },
  }),
  diamond: pushUp("Diamond push-up", { activity: "cardio" }),
  mine: pushUp("Deficit push-up", { ownerId: me.id, activity: null }),
  theirs: pushUp("Archer push-up", { ownerId: someoneElse.id }),
  retired: pushUp("Clap push-up", { retiredAt: now }),
  deleted: pushUp("Pike push-up"),
  squat: pushUp("Air squat", { familyId: SQUATS }),
  noFamily: pushUp("Plank", { familyId: null }),
} satisfies Record<string, SeedExercise>;

await ctx.seed(async (tx) => {
  await writeSeedVocabulary(tx, "equipment", [{ id: BOX, name: "Elevated surface" }], now);
  await writeSeedVocabulary(
    tx,
    "family",
    [
      { id: PUSH_UPS, name: "Push-up" },
      { id: SQUATS, name: "Squat" },
    ],
    now,
  );
  await writeSeedExercises(tx, Object.values(exercises), now);
  await deleteSeedExercise(tx, exercises.deleted.id, now);
});

const variations = (id: string, userId = me.id) =>
  ctx.dispatcher.invoke("modules.training.listVariations", { id }, ctx.as.user(userId));
const names = async (id: string, userId?: string) => {
  const result = await variations(id, userId);
  if (!result.ok) throw new Error(`listVariations failed: ${result.error.code}`);
  return z
    .object({ items: z.array(z.looseObject({ name: z.string() })) })
    .parse(result.value)
    .items.map(({ name }) => name);
};

describe("an exercise's variations", () => {
  test("are the rest of its family, in library order, each with its muscles and equipment", async () => {
    expect(await variations(exercises.pushUp.id)).toEqual({
      ok: true,
      value: {
        items: [
          {
            id: exercises.incline.id,
            name: "Incline push-up",
            alternateNames: [],
            origin: "system",
            retiredAt: null,
            activityCategory: { id: expect.any(String), name: "Strength", retired: false },
            equipmentRequirement: {
              kind: "needs",
              needs: [[{ id: BOX, name: "Elevated surface", retired: false }]],
            },
            family: { id: expect.any(String), name: "Push-up", retired: false },
            muscleGroups: { primary: ["chest", "shoulders"], secondary: [] },
          },
          expect.objectContaining({ name: "Diamond push-up", origin: "system" }),
          expect.objectContaining({ name: "Deficit push-up", origin: "private" }),
        ],
      },
    });
  });

  test("include the user's own, never another user's, a retired or a deleted one", async () => {
    expect(await names(exercises.pushUp.id, someoneElse.id)).toEqual([
      "Archer push-up",
      "Incline push-up",
      "Diamond push-up",
    ]);
  });

  test("of the user's own exercise are its system family members", async () => {
    expect(await names(exercises.mine.id)).toEqual([
      "Incline push-up",
      "Push-up",
      "Diamond push-up",
    ]);
  });

  test("are still listed for a retired exercise", async () => {
    expect(await names(exercises.retired.id)).toEqual([
      "Incline push-up",
      "Push-up",
      "Diamond push-up",
      "Deficit push-up",
    ]);
  });

  test("are none for an exercise with no family or the only one in it", async () => {
    expect(await names(exercises.noFamily.id)).toEqual([]);
    expect(await names(exercises.squat.id)).toEqual([]);
  });

  test("of another user's exercise, a deleted one or a missing one are not found", async () => {
    for (const id of [exercises.theirs.id, exercises.deleted.id, ctx.ids.next()]) {
      expect(await variations(id)).toMatchObject({ ok: false, error: { code: "not_found" } });
    }
  });
});
