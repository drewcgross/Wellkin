import { grantAdministrator } from "@wellkin/core/server";
import { createTestContext } from "@wellkin/core/testing";
import { eq } from "drizzle-orm";
import { describe, expect, test } from "vitest";
import { z } from "zod";
import { trainingServer } from "../../server.ts";
import { type SeedExercise, writeSeedExercises } from "../seed/write-exercises.ts";
import { deleteSeedRoutine, writeSeedRoutines } from "../seed/write-routines.ts";
import { MAX_PERSONAL_TAGS } from "./personal-tag-store.ts";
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
const named = (name: string, ownerId: string | null) => ({
  id: ctx.ids.next(),
  ownerId,
  name,
  steps: [],
});
const routines = {
  fullBody: named("Full body", null),
  retired: named("Old circuit", null),
  doomed: named("Doomed", null),
  mine: named("Leg day", me.id),
  theirs: named("Their day", someoneElse.id),
};
await ctx.seed(async (tx) => {
  await writeSeedExercises(tx, [press], now);
  await writeSeedRoutines(tx, Object.values(routines), now);
  await tx.update(routine).set({ retiredAt: now }).where(eq(routine.id, routines.retired.id));
});

const violating = (rule: string) => ({
  ok: false,
  error: { code: "rule_violation", details: { violations: [{ field: "name", rule }] } },
});

const invoke = (id: string, input: object, userId: string) =>
  ctx.dispatcher.invoke(`modules.training.${id}`, input, ctx.as.user(userId));
type Result = Awaited<ReturnType<typeof invoke>>;
const valueOf = <T extends z.ZodType>(schema: T, result: Result): z.infer<T> => {
  if (!result.ok) throw new Error(result.error.message);
  return schema.parse(result.value);
};
const tagOutput = z.object({ id: z.string(), name: z.string(), version: z.number() });
const listOutput = z.object({
  tags: z.array(
    tagOutput.extend({ exercises: z.array(z.string()), routines: z.array(z.string()) }),
  ),
});

const add = (id: string, name: string, userId = me.id) =>
  invoke("addRoutinePersonalTag", { routine: id, name }, userId);
const remove = (id: string, tag: string, userId = me.id) =>
  invoke("removeRoutinePersonalTag", { routine: id, tag }, userId);
const added = async (id: string, name: string, userId = me.id) =>
  valueOf(z.object({ tag: tagOutput }), await add(id, name, userId)).tag;
const tagExercise = async (name: string, userId = me.id) =>
  valueOf(
    z.object({ tag: tagOutput }),
    await invoke("addPersonalTag", { exercise: press.id, name }, userId),
  ).tag;
const rename = (tag: { id: string; version: number }, name: string, userId = me.id) =>
  invoke("renamePersonalTag", { tag: tag.id, name, expectedVersion: tag.version }, userId);
const tags = async (userId = me.id) =>
  valueOf(listOutput, await invoke("listPersonalTags", {}, userId)).tags;
const tagNamed = async (name: string, userId = me.id) =>
  (await tags(userId)).find((tag) => tag.name === name);

describe("personal tags on routines", () => {
  test("a tag on an exercise goes on a Wellkin routine and the user's own, the same tag", async () => {
    const gym = await tagExercise("Gym");
    // Another case, and spaces around it, still name the same tag.
    expect(await add(routines.fullBody.id, "  gym ")).toEqual({
      ok: true,
      value: { routine: routines.fullBody.id, tag: { id: gym.id, name: "Gym", version: 1 } },
    });
    await added(routines.mine.id, "Gym");
    // Putting it on again changes nothing.
    await added(routines.mine.id, "Gym");
    expect(await tagNamed("Gym")).toMatchObject({
      exercises: [press.id],
      routines: [routines.fullBody.id, routines.mine.id],
    });
  });

  test("a name typed on a routine first makes a tag exercises can have too", async () => {
    const travel = await added(routines.mine.id, "Travel");
    expect(await tagNamed("Travel")).toMatchObject({ exercises: [], routines: [routines.mine.id] });
    expect((await tagExercise("travel")).id).toBe(travel.id);
  });

  test("a rename applies to exercises and routines alike", async () => {
    const tag = await tagExercise("Garage");
    await added(routines.mine.id, "Garage");
    expect(await rename(tag, "Home gym")).toMatchObject({ ok: true });
    expect(await tagNamed("Garage")).toBeUndefined();
    expect(await tagNamed("Home gym")).toMatchObject({
      exercises: [press.id],
      routines: [routines.mine.id],
    });
  });

  test("comes off an exercise and a routine the same way, each on its own", async () => {
    const tag = await tagExercise("Weekend");
    await added(routines.mine.id, "Weekend");
    expect(await remove(routines.mine.id, tag.id)).toEqual({
      ok: true,
      value: { routine: routines.mine.id, tag: tag.id },
    });
    expect(await tagNamed("Weekend")).toMatchObject({ exercises: [press.id], routines: [] });
    // Taking off one that isn't on changes nothing.
    await remove(routines.mine.id, tag.id);

    await added(routines.mine.id, "Weekend");
    await invoke("removePersonalTag", { exercise: press.id, tag: tag.id }, me.id);
    expect(await tagNamed("Weekend")).toMatchObject({
      exercises: [],
      routines: [routines.mine.id],
    });
  });

  test("are private: another user and an administrator neither see nor change them", async () => {
    const tag = await added(routines.fullBody.id, "Private");
    for (const other of [someoneElse, administrator]) {
      expect(await tags(other.id)).toEqual([]);
      const refused = [
        await remove(routines.fullBody.id, tag.id, other.id),
        await rename(tag, "Theirs", other.id),
        await add(routines.mine.id, "Nosy", other.id),
      ];
      for (const result of refused) {
        expect(result).toMatchObject({ ok: false, error: { code: "not_found" } });
      }
      // The same name on the same routine is a tag of their own.
      const own = await added(routines.fullBody.id, "Private", other.id);
      expect(own.id).not.toBe(tag.id);
      await remove(routines.fullBody.id, own.id, other.id);
    }
    expect(await tagNamed("Private")).toMatchObject({
      id: tag.id,
      version: 1,
      routines: [routines.fullBody.id],
    });
  });

  test("stay through a routine's retirement, and leave with one removed from the app", async () => {
    await added(routines.retired.id, "Kept");
    await added(routines.doomed.id, "Kept");
    await ctx.seed((tx) => deleteSeedRoutine(tx, routines.doomed.id, now));
    expect((await tagNamed("Kept"))?.routines).toEqual([routines.retired.id]);
  });

  test("another user's routine, a removed one and a missing one can't be tagged", async () => {
    const tag = await added(routines.mine.id, "Mine");
    for (const id of [routines.theirs.id, routines.doomed.id, ctx.ids.next()]) {
      for (const result of [await add(id, "Mine"), await remove(id, tag.id)]) {
        expect(result).toMatchObject({ ok: false, error: { code: "not_found" } });
      }
    }
  });

  test("need a name, and share one limit with the tags on exercises", async () => {
    expect(await add(routines.mine.id, "  ")).toMatchObject(violating("required"));

    const collector = await ctx.createUser();
    for (let index = 0; index < MAX_PERSONAL_TAGS; index += 1) {
      await tagExercise(`Tag ${index}`, collector.id);
    }
    expect(await add(routines.fullBody.id, "One more", collector.id)).toMatchObject(
      violating("too_many"),
    );
    expect(await add(routines.fullBody.id, "tag 0", collector.id)).toMatchObject({ ok: true });
  });
});
