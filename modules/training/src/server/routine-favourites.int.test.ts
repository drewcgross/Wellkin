import { grantAdministrator } from "@wellkin/core/server";
import { createTestContext } from "@wellkin/core/testing";
import { eq } from "drizzle-orm";
import { describe, expect, test } from "vitest";
import { z } from "zod";
import { trainingServer } from "../../server.ts";
import { reps, stepBuilder } from "../seed/routine-steps.ts";
import { type SeedExercise, writeSeedExercises } from "../seed/write-exercises.ts";
import { deleteSeedRoutine, writeSeedRoutines } from "../seed/write-routines.ts";
import { routineSummaryOutput } from "./routine-output.ts";
import { routine } from "./schema.ts";

const ctx = await createTestContext({ modules: [trainingServer] });
const now = new Date("2026-02-01T08:00:00Z");
const me = await ctx.createUser();
const someoneElse = await ctx.createUser();
const administrator = await ctx.createUser();
await grantAdministrator(ctx.db, ctx, {
  userId: administrator.id,
  grantedBy: { kind: "system", id: "operator" },
});

const press: SeedExercise = {
  id: ctx.ids.next(),
  ownerId: null,
  name: "Press",
  activity: "strength",
  equipment: { kind: "none" },
  performanceFields: ["repetitions"],
};
const build = stepBuilder(() => ctx.ids.next());
const steps = [build.exercise(press.id, 3, { repetitions: reps(5) })];
const routines = {
  fullBody: { id: ctx.ids.next(), ownerId: null, name: "Full body", steps },
  mine: { id: ctx.ids.next(), ownerId: me.id, name: "Leg day", steps },
  theirs: { id: ctx.ids.next(), ownerId: someoneElse.id, name: "Their day", steps },
};
await ctx.seed(async (tx) => {
  await writeSeedExercises(tx, [press], now);
  await writeSeedRoutines(tx, Object.values(routines), now);
});
/** Another of Wellkin's routines, for a test that changes it. */
async function another(name: string) {
  const id = ctx.ids.next();
  await ctx.seed((tx) => writeSeedRoutines(tx, [{ id, ownerId: null, name, steps }], now));
  return id;
}

const invoke = (id: string, input: object, userId = me.id) =>
  ctx.dispatcher.invoke(id, input, ctx.as.user(userId));
const mark = (id: string, favourite = true, userId = me.id) =>
  invoke("modules.training.setRoutineFavourite", { routine: id, favourite }, userId);
const valueOf = <T extends z.ZodType>(
  schema: T,
  result: Awaited<ReturnType<typeof invoke>>,
): z.infer<T> => {
  if (!result.ok) throw new Error(result.error.message);
  return schema.parse(result.value);
};
const favourites = async (userId = me.id) =>
  valueOf(
    z.object({ exercises: z.array(z.string()), routines: z.array(z.string()) }),
    await invoke("modules.training.listFavourites", {}, userId),
  );
const listed = async (userId = me.id) =>
  valueOf(
    z.object({ items: z.array(routineSummaryOutput) }),
    await invoke("modules.training.listRoutines", {}, userId),
  ).items;

describe("favourite routines", () => {
  test("a user marks a Wellkin routine and their own, once each, and unmarks them", async () => {
    expect(await mark(routines.fullBody.id)).toEqual({
      ok: true,
      value: { routine: routines.fullBody.id, favourite: true },
    });
    await mark(routines.fullBody.id);
    await mark(routines.mine.id);
    expect(await favourites()).toEqual({
      exercises: [],
      routines: [routines.fullBody.id, routines.mine.id],
    });

    expect(await mark(routines.fullBody.id, false)).toEqual({
      ok: true,
      value: { routine: routines.fullBody.id, favourite: false },
    });
    // Unmarking one that isn't a favourite changes nothing.
    await mark(routines.fullBody.id, false);
    expect((await favourites()).routines).toEqual([routines.mine.id]);
    await mark(routines.mine.id, false);
  });

  test("stay beside the user's favourite exercises", async () => {
    await invoke("modules.training.setFavourite", { exercise: press.id, favourite: true });
    await mark(routines.mine.id);
    expect(await favourites()).toEqual({ exercises: [press.id], routines: [routines.mine.id] });
    await mark(routines.mine.id, false);
    expect((await favourites()).exercises).toEqual([press.id]);
  });

  test("are private: another user and an administrator neither see nor change them", async () => {
    await mark(routines.fullBody.id);
    for (const other of [someoneElse, administrator]) {
      expect((await favourites(other.id)).routines).toEqual([]);
      // Theirs is their own mark on the same routine, never the user's.
      await mark(routines.fullBody.id, true, other.id);
      await mark(routines.fullBody.id, false, other.id);
      expect(await mark(routines.mine.id, true, other.id)).toMatchObject({
        ok: false,
        error: { code: "not_found" },
      });
    }
    expect((await favourites()).routines).toEqual([routines.fullBody.id]);
    await mark(routines.fullBody.id, false);
  });

  test("another user's routine, a removed one and a missing one can't be marked", async () => {
    const removed = await another("Removed");
    await mark(removed);
    await ctx.seed((tx) => deleteSeedRoutine(tx, removed, now));
    expect((await favourites()).routines).toEqual([]);
    for (const id of [routines.theirs.id, removed, ctx.ids.next()]) {
      expect(await mark(id)).toMatchObject({ ok: false, error: { code: "not_found" } });
    }
  });

  test("a retired favourite stays, listed as retired only to whoever marked it", async () => {
    const id = await another("Old circuit");
    await mark(id);
    await ctx.seed(async (tx) => {
      await tx.update(routine).set({ retiredAt: now }).where(eq(routine.id, id));
    });

    expect((await favourites()).routines).toEqual([id]);
    expect((await listed()).find((item) => item.id === id)?.retiredAt).toBe(now.toISOString());
    for (const other of [someoneElse, administrator]) {
      expect((await listed(other.id)).map((item) => item.id)).not.toContain(id);
    }

    // It can still be unmarked, and then it is out of the list.
    await mark(id, false);
    expect((await listed()).map((item) => item.id)).not.toContain(id);
  });

  test("a favourite Wellkin routine that isn't ready is listed to whoever marked it", async () => {
    const id = ctx.ids.next();
    await ctx.seed((tx) =>
      writeSeedRoutines(tx, [{ id, ownerId: null, name: "Half built", steps: [] }], now),
    );
    await mark(id);
    expect((await listed()).find((item) => item.id === id)).toMatchObject({
      ready: false,
      retiredAt: null,
    });
    expect((await listed(someoneElse.id)).map((item) => item.id)).not.toContain(id);
    await mark(id, false);
  });
});
