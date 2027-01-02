import { grantAdministrator, migrateModules } from "@wellkin/core/server";
import { createTestContext } from "@wellkin/core/testing";
import { eq, sql } from "drizzle-orm";
import { afterEach, describe, expect, test } from "vitest";
import { z } from "zod";
import { trainingServer } from "../../server.ts";
import { BASELINE } from "../baseline/catalogue.ts";
import { RoutineLevel } from "../routine/routine-document.ts";
import { reps } from "../seed/routine-steps.ts";
import { deleteSeedRoutine } from "../seed/write-routines.ts";
import { STARTERS } from "../starter/catalogue.ts";
import type { StarterRoutine, Starters } from "../starter/starter.ts";
import { baselineId } from "./import-baseline.ts";
import { importStarters } from "./import-starters.ts";
import { routineGroupOutput } from "./routine-groups.ts";
import { routineOutput } from "./routine-output.ts";
import { exercise } from "./schema.ts";
import { systemRoutineGroupOutput } from "./system-routine-groups.ts";

const ctx = await createTestContext({ modules: [trainingServer] });
const administrator = await ctx.createUser();
await grantAdministrator(ctx.db, ctx, {
  userId: administrator.id,
  grantedBy: { kind: "system", id: "operator" },
});
const user = await ctx.createUser();

const value = <T extends z.ZodType>(shape: T, result: unknown) =>
  shape.parse(z.object({ ok: z.literal(true), value: z.unknown() }).parse(result).value);
const administer = (capability: string, input: object) =>
  ctx.dispatcher.invoke(`modules.training.${capability}`, input, {
    principal: { kind: "user", id: administrator.id },
    subject: { kind: "global" },
  });
const asUser = (capability: string, input: object) =>
  ctx.dispatcher.invoke(`modules.training.${capability}`, input, ctx.as.user(user.id));
const open = async (key: string) =>
  value(routineOutput, await asUser("getRoutine", { id: baselineId("routine", key) }));
const groups = async () =>
  value(z.object({ items: z.array(routineGroupOutput) }), await asUser("listRoutineGroups", {}))
    .items;
const groupNames = async () => (await groups()).map(({ name }) => name);
const migrate = () => migrateModules(ctx.db, [trainingServer]);

const starter = (key: string, name: string, catalogueKey = "push-up"): StarterRoutine => ({
  key,
  name,
  level: RoutineLevel.Beginner,
  description: "For a test.",
  note: null,
  steps: (build, of) => [build.exercise(of(catalogueKey), 2, { repetitions: reps(8) })],
});
/** A group of two new routines, as few as users see, all named after `key`, which no other test uses. */
const batch = (key: string): Starters => ({
  routines: [starter(key, `Routine ${key}`), starter(`${key}-two`, `Routine ${key} two`)],
  groups: [
    {
      key,
      name: `Group ${key}`,
      level: null,
      description: "For a test.",
      routines: [key, `${key}-two`],
    },
  ],
});
const run = (starters: Starters) => importStarters(ctx.db, starters, BASELINE.exercises);

const changePushUp = (change: Partial<typeof exercise.$inferInsert>) =>
  ctx.seed(async (tx) => {
    await tx.update(exercise).set(change).where(eq(exercise.catalogueKey, "push-up"));
  });

/** Every routine, group and history row, as stored. */
const stored = async () =>
  (
    await ctx.db.execute(sql`
      SELECT to_jsonb(r) AS row FROM mod_training.routine r
      UNION ALL SELECT to_jsonb(g) FROM mod_training.routine_group g
      UNION ALL SELECT to_jsonb(h) FROM mod_training.routine_history h
      UNION ALL SELECT to_jsonb(h) FROM mod_training.routine_group_history h
      ORDER BY 1`)
  ).rows;

describe("the starter routines and groups Wellkin ships", () => {
  test("users see each group on migrate, its routines in order", async () => {
    const nameOf = new Map(STARTERS.routines.map(({ key, name }) => [key, name]));
    const seen = (await groups()).map(({ name, routines }) => ({
      name,
      routines: routines.map((each) => each.name),
    }));
    expect(seen.toSorted((a, b) => a.name.localeCompare(b.name))).toEqual(
      STARTERS.groups
        .map(({ name, routines }) => ({ name, routines: routines.map((key) => nameOf.get(key)) }))
        .toSorted((a, b) => a.name.localeCompare(b.name)),
    );
  });

  test("users can open every routine", async () => {
    for (const { key, name } of STARTERS.routines) {
      const opened = await open(key);
      expect(opened).toMatchObject({ name, origin: "system", version: 1, retiredAt: null });
    }
  });

  test("migrating again changes nothing, and adds no history", async () => {
    const before = await stored();
    await migrate();
    await run(STARTERS);
    expect(await stored()).toEqual(before);
  });
});

describe("importing again", () => {
  test("never overwrites a routine or a group an administrator edited", async () => {
    await run(batch("edited"));
    const { steps: _steps, ...was } = await open("edited");
    value(
      routineOutput,
      await administer("editSystemRoutine", {
        id: was.id,
        expectedVersion: was.version,
        name: "Renamed",
        steps: [],
      }),
    );
    const id = baselineId("routine-group", "edited");
    value(
      systemRoutineGroupOutput,
      await administer("editRoutineGroup", {
        id,
        expectedVersion: 1,
        name: "Renamed group",
        routines: [baselineId("routine", "core"), baselineId("routine", "stretching")],
      }),
    );
    const before = await stored();

    await run(batch("edited"));

    expect(await stored()).toEqual(before);
    expect(await open("edited")).toMatchObject({ name: "Renamed", steps: [], version: 2 });
    expect(await groupNames()).toContain("Renamed group");
    expect(await groupNames()).not.toContain("Group edited");
  });

  test("never brings back a retired routine or group", async () => {
    await run(batch("retired"));
    expect(await groupNames()).toContain("Group retired");
    const id = baselineId("routine", "retired");
    value(routineOutput, await administer("retireSystemRoutine", { id, expectedVersion: 1 }));
    value(
      systemRoutineGroupOutput,
      await administer("retireRoutineGroup", {
        id: baselineId("routine-group", "retired"),
        expectedVersion: 1,
      }),
    );

    await run(batch("retired"));

    expect((await open("retired")).retiredAt).not.toBeNull();
    expect(await groupNames()).not.toContain("Group retired");
  });

  test("never brings back a deleted routine", async () => {
    await run(batch("deleted"));
    const id = baselineId("routine", "deleted");
    await ctx.seed((tx) => deleteSeedRoutine(tx, id, new Date("2026-02-01")));

    await run(batch("deleted"));

    expect(await asUser("getRoutine", { id })).toMatchObject({
      ok: false,
      error: { code: "not_found" },
    });
  });

  test("adds what a later batch has beside what is stored", async () => {
    const first = batch("first");
    const later = batch("later");
    await run(first);
    await run({
      routines: [...first.routines, ...later.routines],
      groups: [...first.groups, ...later.groups],
    });

    expect(await groupNames()).toEqual(expect.arrayContaining(["Group first", "Group later"]));
  });
});

describe("what an administrator did first", () => {
  test("a group whose name is taken, ignoring case, is left out and the rest imported", async () => {
    value(
      systemRoutineGroupOutput,
      await administer("createRoutineGroup", {
        id: ctx.ids.next(),
        name: "GROUP TAKEN",
        routines: [baselineId("routine", "core"), baselineId("routine", "stretching")],
      }),
    );

    await run(batch("taken"));

    expect(await groupNames()).toContain("GROUP TAKEN");
    expect(await groupNames()).not.toContain("Group taken");
    expect(await open("taken")).toMatchObject({ name: "Routine taken" });
  });

  describe("to an exercise", () => {
    afterEach(() =>
      changePushUp({ retiredAt: null, performanceFields: ["repetitions", "reps-in-reserve"] }),
    );

    test.each([
      ["retired", { retiredAt: new Date("2026-02-01") }],
      ["recording something else", { performanceFields: ["hold"] }],
    ])("%s never stops the import, and the step keeps its target", async (what, change) => {
      const key = what.replaceAll(" ", "-");
      await changePushUp(change);
      await run(batch(key));

      expect((await open(key)).steps).toMatchObject([
        {
          meaning: { performanceFields: ["repetitions", "reps-in-reserve"] },
          sets: [{ targets: { repetitions: reps(8) } }, { targets: { repetitions: reps(8) } }],
        },
      ]);
    });
  });
});

describe("a reference that doesn't exist", () => {
  const good = batch("beside-a-mistake");
  test.each<[string, Starters, string]>([
    [
      "an exercise",
      { ...good, routines: [...good.routines, starter("lost", "Lost", "moon-walk")] },
      "Starter routine lost names exercise moon-walk, which the baseline lacks",
    ],
    [
      "a routine",
      { ...good, routines: [starter("other", "Other")] },
      "Starter group beside-a-mistake names routine beside-a-mistake, which isn't a starter",
    ],
  ])("fails, importing nothing: %s", async (_what, starters, message) => {
    const before = await stored();
    await expect(run(starters)).rejects.toThrow(message);
    expect(await stored()).toEqual(before);
  });
});
