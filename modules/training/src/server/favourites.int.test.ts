import { createTestContext } from "@wellkin/core/testing";
import { eq } from "drizzle-orm";
import { describe, expect, test } from "vitest";
import { trainingServer } from "../../server.ts";
import {
  deleteSeedExercise,
  type SeedExercise,
  writeSeedExercises,
} from "../seed/write-exercises.ts";
import { exercise } from "./schema.ts";

// Nothing creates or retires exercises through a capability yet, so they are arranged with the
// module's seed writers, and retired in the seed transaction, as an administrator will.
const ctx = await createTestContext({ modules: [trainingServer] });
const now = new Date("2026-02-01T08:00:00Z");
const me = await ctx.createUser();
const someoneElse = await ctx.createUser();

const base = {
  ownerId: null,
  activity: "strength",
  equipment: { kind: "none" },
  performanceFields: ["repetitions"],
} as const;
const exercises = {
  pushUp: { ...base, id: ctx.ids.next(), name: "Push-up" },
  squat: { ...base, id: ctx.ids.next(), name: "Air squat" },
  plank: { ...base, id: ctx.ids.next(), name: "Plank" },
  burpee: { ...base, id: ctx.ids.next(), name: "Burpee" },
  mine: { ...base, id: ctx.ids.next(), ownerId: me.id, name: "Deficit push-up" },
  theirs: { ...base, id: ctx.ids.next(), ownerId: someoneElse.id, name: "Archer push-up" },
} satisfies Record<string, SeedExercise>;

await ctx.seed(async (tx) => {
  await writeSeedExercises(tx, Object.values(exercises), now);
});

const invoke = (id: string, input: object, userId = me.id) =>
  ctx.dispatcher.invoke(id, input, ctx.as.user(userId));
const mark = (id: string, favourite = true, userId = me.id) =>
  invoke("modules.training.setFavourite", { exercise: id, favourite }, userId);
const favourites = (userId = me.id) => invoke("modules.training.listFavourites", {}, userId);

describe("favourite exercises", () => {
  test("a user marks a system exercise and their own as favourites, and unmarks one", async () => {
    expect(await mark(exercises.pushUp.id)).toEqual({
      ok: true,
      value: { exercise: exercises.pushUp.id, favourite: true },
    });
    await mark(exercises.mine.id);
    expect(await favourites()).toEqual({
      ok: true,
      value: {
        exercises: expect.arrayContaining([exercises.pushUp.id, exercises.mine.id]),
        routines: [],
      },
    });

    expect(await mark(exercises.pushUp.id, false)).toEqual({
      ok: true,
      value: { exercise: exercises.pushUp.id, favourite: false },
    });
    expect(await favourites()).toEqual({
      ok: true,
      value: { exercises: [exercises.mine.id], routines: [] },
    });

    await mark(exercises.mine.id, false);
  });

  test("marking twice keeps one favourite, and unmarking one that isn't changes nothing", async () => {
    await mark(exercises.plank.id);
    expect(await mark(exercises.plank.id)).toMatchObject({ ok: true, value: { favourite: true } });
    expect(await mark(exercises.squat.id, false)).toMatchObject({
      ok: true,
      value: { favourite: false },
    });
    expect(await favourites()).toEqual({
      ok: true,
      value: { exercises: [exercises.plank.id], routines: [] },
    });

    await mark(exercises.plank.id, false);
  });

  test("another user's favourites are never visible", async () => {
    await mark(exercises.pushUp.id);
    expect(await favourites(someoneElse.id)).toEqual({
      ok: true,
      value: { exercises: [], routines: [] },
    });

    await mark(exercises.pushUp.id, false);
  });

  test("an exercise deleted outside the application leaves the favourites", async () => {
    await mark(exercises.burpee.id);
    await ctx.seed((tx) => deleteSeedExercise(tx, exercises.burpee.id, now));

    expect(await favourites()).toEqual({ ok: true, value: { exercises: [], routines: [] } });
  });

  test("another user's exercise, a deleted one and a missing one can't be marked", async () => {
    for (const id of [exercises.theirs.id, exercises.burpee.id, ctx.ids.next()]) {
      expect(await mark(id)).toMatchObject({ ok: false, error: { code: "not_found" } });
    }
  });

  test("a favourite survives its exercise's retirement, and can still be unmarked", async () => {
    await mark(exercises.squat.id);
    await ctx.seed(async (tx) => {
      await tx.update(exercise).set({ retiredAt: now }).where(eq(exercise.id, exercises.squat.id));
    });

    expect(await favourites()).toEqual({
      ok: true,
      value: { exercises: [exercises.squat.id], routines: [] },
    });
    expect(await mark(exercises.squat.id, false)).toMatchObject({
      ok: true,
      value: { favourite: false },
    });
  });
});
