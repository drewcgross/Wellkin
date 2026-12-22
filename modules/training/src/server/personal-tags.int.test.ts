import { createTestContext } from "@wellkin/core/testing";
import { describe, expect, test } from "vitest";
import { z } from "zod";
import { trainingServer } from "../../server.ts";
import { MAX_PERSONAL_TAGS } from "./personal-tag-store.ts";
import {
  deleteSeedExercise,
  type SeedExercise,
  writeSeedExercises,
} from "../seed/write-exercises.ts";

// Nothing creates exercises through a capability yet, so they are arranged with the module's
// seed writers.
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
  burpee: { ...base, id: ctx.ids.next(), name: "Burpee" },
  mine: { ...base, id: ctx.ids.next(), ownerId: me.id, name: "Deficit push-up" },
  theirs: { ...base, id: ctx.ids.next(), ownerId: someoneElse.id, name: "Archer push-up" },
} satisfies Record<string, SeedExercise>;

await ctx.seed(async (tx) => {
  await writeSeedExercises(tx, Object.values(exercises), now);
});

const invoke = (id: string, input: object, userId = me.id) =>
  ctx.dispatcher.invoke(id, input, ctx.as.user(userId));
const add = (exercise: string, name: string, userId = me.id) =>
  invoke("modules.training.addPersonalTag", { exercise, name }, userId);
const remove = (exercise: string, tag: string, userId = me.id) =>
  invoke("modules.training.removePersonalTag", { exercise, tag }, userId);
const listed = z.object({
  tags: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      version: z.number(),
      exercises: z.array(z.string()),
    }),
  ),
});
const tagged = z.object({ tag: z.object({ id: z.string(), version: z.number() }) });
const tags = async (userId = me.id) => {
  const result = await invoke("modules.training.listPersonalTags", {}, userId);
  if (!result.ok) throw new Error(result.error.message);
  return listed.parse(result.value).tags;
};
const added = async (exercise: string, name: string, userId = me.id) => {
  const result = await add(exercise, name, userId);
  if (!result.ok) throw new Error(result.error.message);
  return tagged.parse(result.value).tag;
};

describe("personal tags", () => {
  test("typing a new name creates the tag on a system exercise, and typing it again reuses it", async () => {
    const home = await added(exercises.pushUp.id, "Home");
    // Another case, and spaces around it, still name the same tag.
    expect(await add(exercises.mine.id, "  home ")).toEqual({
      ok: true,
      value: { exercise: exercises.mine.id, tag: { id: home.id, name: "Home", version: 1 } },
    });

    expect(await tags()).toEqual([
      {
        id: home.id,
        name: "Home",
        version: 1,
        exercises: [exercises.pushUp.id, exercises.mine.id],
      },
    ]);
    // The system exercise is unchanged, and nobody else sees the tag.
    expect(await tags(someoneElse.id)).toEqual([]);

    await remove(exercises.pushUp.id, home.id);
    await remove(exercises.mine.id, home.id);
  });

  test("tags are listed by name, each with its exercises, and a tag named like an activity is only a tag", async () => {
    const strength = await added(exercises.squat.id, "Strength");
    const garage = await added(exercises.squat.id, "garage");
    await added(exercises.pushUp.id, "Strength");

    expect(await tags()).toMatchObject([
      { id: garage.id, name: "garage", exercises: [exercises.squat.id] },
      { name: "Home", exercises: [] },
      { id: strength.id, name: "Strength", exercises: [exercises.squat.id, exercises.pushUp.id] },
    ]);

    await remove(exercises.squat.id, strength.id);
    await remove(exercises.squat.id, garage.id);
    await remove(exercises.pushUp.id, strength.id);
  });

  test("adding a tag twice keeps it once, and taking off one that isn't on changes nothing", async () => {
    const home = await added(exercises.squat.id, "Home");
    await added(exercises.squat.id, "Home");
    expect(await remove(exercises.pushUp.id, home.id)).toEqual({
      ok: true,
      value: { exercise: exercises.pushUp.id, tag: home.id },
    });
    expect((await tags()).find(({ id }) => id === home.id)?.exercises).toEqual([
      exercises.squat.id,
    ]);

    await remove(exercises.squat.id, home.id);
    expect((await tags()).find(({ id }) => id === home.id)?.exercises).toEqual([]);
  });

  test("a rename applies everywhere the tag is", async () => {
    const home = await added(exercises.pushUp.id, "Home");
    await added(exercises.mine.id, "Home");

    expect(
      await invoke("modules.training.renamePersonalTag", {
        tag: home.id,
        name: "Living room",
        expectedVersion: home.version,
      }),
    ).toEqual({ ok: true, value: { id: home.id, name: "Living room", version: home.version + 1 } });
    expect((await tags()).find(({ id }) => id === home.id)).toEqual({
      id: home.id,
      name: "Living room",
      version: home.version + 1,
      exercises: [exercises.pushUp.id, exercises.mine.id],
    });

    await invoke("modules.training.renamePersonalTag", {
      tag: home.id,
      name: "Home",
      expectedVersion: home.version + 1,
    });
    await remove(exercises.pushUp.id, home.id);
    await remove(exercises.mine.id, home.id);
  });

  test("a rename can't take another tag's name, nor be blank, nor apply to a stale version", async () => {
    const home = await added(exercises.pushUp.id, "Home");
    await added(exercises.pushUp.id, "Garage");
    const rename = (name: string, expectedVersion = home.version) =>
      invoke("modules.training.renamePersonalTag", { tag: home.id, name, expectedVersion });

    expect(await rename("GARAGE")).toMatchObject({
      ok: false,
      error: {
        code: "rule_violation",
        details: { violations: [{ field: "name", rule: "name_taken" }] },
      },
    });
    expect(await rename("   ")).toMatchObject({
      ok: false,
      error: {
        code: "rule_violation",
        details: { violations: [{ field: "name", rule: "required" }] },
      },
    });
    expect(await rename("Den", home.version + 1)).toMatchObject({
      ok: false,
      error: { code: "conflict" },
    });
    // Its own name in other letters is fine.
    expect(await rename("HOME")).toMatchObject({ ok: true, value: { name: "HOME" } });

    for (const { id } of await tags()) await remove(exercises.pushUp.id, id);
  });

  test("a blank name adds nothing", async () => {
    expect(await add(exercises.pushUp.id, " ")).toMatchObject({
      ok: false,
      error: {
        code: "rule_violation",
        details: { violations: [{ field: "name", rule: "required" }] },
      },
    });
  });

  test("another user's tags can't be seen, matched, put on or taken off", async () => {
    const theirs = await added(exercises.pushUp.id, "Weekend", someoneElse.id);

    expect((await tags()).map(({ name }) => name)).not.toContain("Weekend");
    // Typing the same name makes the user a tag of their own.
    const mine = await added(exercises.pushUp.id, "Weekend");
    expect(mine.id).not.toBe(theirs.id);
    expect(await remove(exercises.pushUp.id, theirs.id)).toMatchObject({
      ok: false,
      error: { code: "not_found" },
    });
    expect(
      await invoke("modules.training.renamePersonalTag", {
        tag: theirs.id,
        name: "Mine now",
        expectedVersion: theirs.version,
      }),
    ).toMatchObject({ ok: false, error: { code: "not_found" } });
    expect((await tags(someoneElse.id)).map(({ name }) => name)).toEqual(["Weekend"]);
  });

  test("another user's exercise, a deleted one and a missing one can't be tagged", async () => {
    await ctx.seed((tx) => deleteSeedExercise(tx, exercises.burpee.id, now));
    for (const id of [exercises.theirs.id, exercises.burpee.id, ctx.ids.next()]) {
      expect(await add(id, "Home")).toMatchObject({ ok: false, error: { code: "not_found" } });
    }
  });

  test("an exercise deleted outside the application leaves its tags", async () => {
    const gone = { ...base, id: ctx.ids.next(), name: "Jumping jack" };
    await ctx.seed((tx) => writeSeedExercises(tx, [gone], now));
    const cardio = await added(gone.id, "Cardio");
    await ctx.seed((tx) => deleteSeedExercise(tx, gone.id, now));

    expect((await tags()).find(({ id }) => id === cardio.id)?.exercises).toEqual([]);
  });

  test("a user may have so many tags: one more is refused, an existing one still goes on", async () => {
    const collector = await ctx.createUser();
    for (let index = 1; index <= MAX_PERSONAL_TAGS; index += 1) {
      await added(exercises.pushUp.id, `Tag ${index}`, collector.id);
    }

    expect(await add(exercises.squat.id, "One too many", collector.id)).toMatchObject({
      ok: false,
      error: {
        code: "rule_violation",
        details: { violations: [{ field: "name", rule: "too_many" }] },
      },
    });
    expect(await add(exercises.squat.id, "tag 1", collector.id)).toMatchObject({ ok: true });
    expect(await tags(collector.id)).toHaveLength(MAX_PERSONAL_TAGS);
  });
});
