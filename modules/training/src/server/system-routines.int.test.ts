import { type Clock, grantAdministrator, type Invocation } from "@wellkin/core/server";
import { createTestContext } from "@wellkin/core/testing";
import { describe, expect, test } from "vitest";
import { z } from "zod";
import { trainingServer } from "../../server.ts";
import { reps, stepBuilder, type StepInput } from "../seed/routine-steps.ts";
import { writeSeedExercises } from "../seed/write-exercises.ts";
import { routineOutput } from "./routine-output.ts";

const now = new Date("2026-03-01T09:30:00Z");
const clock: Clock = { now: () => now };
const ctx = await createTestContext({ modules: [trainingServer], clock });
const administrator = await ctx.createUser();
await grantAdministrator(ctx.db, ctx, {
  userId: administrator.id,
  grantedBy: { kind: "system", id: "operator" },
});
const user = await ctx.createUser();

const SQUAT = ctx.ids.next();
const MINE = ctx.ids.next();
const recorded = {
  activity: "strength",
  equipment: { kind: "none" },
  performanceFields: ["repetitions"],
} as const;
await ctx.seed((tx) =>
  writeSeedExercises(
    tx,
    [
      { ...recorded, id: SQUAT, name: "Test squat", ownerId: null },
      { ...recorded, id: MINE, name: "Administrator's own", ownerId: administrator.id },
    ],
    now,
  ),
);

const onGlobal = (id: string): Invocation => ({
  principal: { kind: "user", id },
  subject: { kind: "global" },
});
const administer = (capability: string, input: object, by = administrator.id) =>
  ctx.dispatcher.invoke(`modules.training.${capability}`, input, onGlobal(by));
const asUser = (capability: string, input: object, id = user.id) =>
  ctx.dispatcher.invoke(`modules.training.${capability}`, input, ctx.as.user(id));

async function value<T extends z.ZodType>(shape: T, result: Promise<unknown>) {
  return shape.parse(
    z.object({ ok: z.literal(true), value: z.unknown() }).parse(await result).value,
  );
}
const listed = z.object({ items: z.array(z.looseObject({ id: z.string(), ready: z.boolean() })) });
const idsOf = async (result: Promise<unknown>) =>
  (await value(listed, result)).items.map(({ id }) => id);

const build = stepBuilder(() => ctx.ids.next());
const using = (exerciseId: string): StepInput[] => [
  { ...build.exercise(exerciseId, 2, { repetitions: reps(8) }), exerciseVersion: 1 },
];

/** A new system routine, made by the administrator. */
const made = (name: string, steps: StepInput[] = using(SQUAT)) =>
  value(routineOutput, administer("createSystemRoutine", { id: ctx.ids.next(), name, steps }));

describe("creating a system routine", () => {
  test("makes a Wellkin routine every user sees", async () => {
    const id = ctx.ids.next();

    const created = await administer("createSystemRoutine", {
      id,
      name: "Leg day",
      steps: using(SQUAT),
    });

    expect(created).toMatchObject({
      ok: true,
      value: { id, name: "Leg day", origin: "system", ready: true, version: 1 },
      meta: { outcome: "created" },
    });
    expect(await idsOf(asUser("listRoutines", {}))).toContain(id);
    expect(await idsOf(administer("listSystemRoutines", {}))).toContain(id);
  });

  test("replays a retry, and refuses another routine under the same id", async () => {
    const sent = { id: ctx.ids.next(), name: "Leg day", steps: using(SQUAT) };
    await administer("createSystemRoutine", sent);

    expect(await administer("createSystemRoutine", sent)).toMatchObject({
      ok: true,
      meta: { outcome: "replayed" },
    });
    expect(await administer("createSystemRoutine", { ...sent, name: "Arm day" })).toMatchObject({
      ok: false,
      error: { code: "conflict" },
    });
  });

  test("refuses a private exercise, the administrator's own included", async () => {
    const steps = using(MINE);
    const refusal = {
      ok: false,
      error: {
        code: "rule_violation",
        details: { violations: [{ field: `${steps[0]?.id}.exerciseId`, rule: "unknown" }] },
      },
    };

    expect(
      await administer("createSystemRoutine", { id: ctx.ids.next(), name: "Leg day", steps }),
    ).toMatchObject(refusal);
    const routine = await made("Leg day");
    expect(
      await administer("editSystemRoutine", {
        id: routine.id,
        name: "Leg day",
        steps,
        expectedVersion: 1,
      }),
    ).toMatchObject(refusal);
  });
});

test("edits a system routine for every user, never a copy of it", async () => {
  const routine = await made("Leg day");
  const copy = await value(
    routineOutput,
    asUser("copyRoutine", { id: ctx.ids.next(), source: routine.id }),
  );
  const edit = { id: routine.id, name: "Lower body", steps: using(SQUAT) };

  expect(await administer("editSystemRoutine", { ...edit, expectedVersion: 1 })).toMatchObject({
    ok: true,
    value: { name: "Lower body", version: 2 },
  });
  expect(await asUser("getRoutine", { id: routine.id })).toMatchObject({
    value: { name: "Lower body" },
  });
  expect(await asUser("getRoutine", { id: copy.id })).toMatchObject({
    value: { name: copy.name, version: 1 },
  });
  expect(await administer("editSystemRoutine", { ...edit, expectedVersion: 1 })).toMatchObject({
    ok: false,
    error: { code: "conflict" },
  });
});

test("a routine that became not ready leaves the catalogue, but stays open to who has it", async () => {
  const routine = await made("Leg day");
  await asUser("setRoutineFavourite", { routine: routine.id, favourite: true });
  const stranger = await ctx.createUser();

  const saved = await administer("editSystemRoutine", {
    id: routine.id,
    name: "Leg day",
    steps: [],
    expectedVersion: 1,
  });

  expect(saved).toMatchObject({ ok: true, value: { ready: false } });
  expect(await idsOf(asUser("listRoutines", {}, stranger.id))).not.toContain(routine.id);
  expect(await asUser("getRoutine", { id: routine.id }, stranger.id)).toMatchObject({ ok: true });
  expect((await value(listed, asUser("listRoutines", {}))).items).toContainEqual(
    expect.objectContaining({ id: routine.id, ready: false }),
  );
  expect((await value(listed, administer("listSystemRoutines", {}))).items).toContainEqual(
    expect.objectContaining({ id: routine.id, ready: false }),
  );
});

test("retires a system routine from every catalogue, and restores it", async () => {
  const { id } = await made("Leg day");

  expect(await administer("retireSystemRoutine", { id, expectedVersion: 1 })).toMatchObject({
    ok: true,
    value: { retiredAt: now.toISOString(), version: 2 },
  });
  expect(await idsOf(asUser("listRoutines", {}))).not.toContain(id);
  expect(await idsOf(administer("listSystemRoutines", {}))).not.toContain(id);
  expect(await idsOf(administer("listSystemRoutines", { includeRetired: true }))).toContain(id);

  expect(await administer("restoreSystemRoutine", { id, expectedVersion: 2 })).toMatchObject({
    ok: true,
    value: { retiredAt: null, version: 3 },
  });
  expect(await idsOf(asUser("listRoutines", {}))).toContain(id);
});

describe("who and what administration reaches", () => {
  test("never a private routine, the administrator's own included", async () => {
    const { id } = await value(
      routineOutput,
      asUser(
        "createRoutine",
        { id: ctx.ids.next(), name: "My legs", steps: using(SQUAT) },
        administrator.id,
      ),
    );
    const notFound = { ok: false, error: { code: "not_found" } };
    const at = { id, expectedVersion: 1 };

    expect(await idsOf(administer("listSystemRoutines", { includeRetired: true }))).not.toContain(
      id,
    );
    expect(
      await administer("editSystemRoutine", { ...at, name: "Taken", steps: [] }),
    ).toMatchObject(notFound);
    expect(await administer("retireSystemRoutine", at)).toMatchObject(notFound);
    expect(await administer("restoreSystemRoutine", at)).toMatchObject(notFound);
  });

  test("refuses everyone but an administrator", async () => {
    const { id } = await made("Leg day");
    const calls: [string, object][] = [
      ["listSystemRoutines", {}],
      ["listRoutinesUsingExercise", { id: SQUAT }],
      ["createSystemRoutine", { id: ctx.ids.next(), name: "Leg day", steps: [] }],
      ["editSystemRoutine", { id, name: "Leg day", steps: [], expectedVersion: 1 }],
      ["retireSystemRoutine", { id, expectedVersion: 1 }],
      ["restoreSystemRoutine", { id, expectedVersion: 1 }],
    ];
    for (const [capability, input] of calls) {
      const answer = await administer(capability, input, user.id);
      expect({ capability, answer }).toMatchObject({
        capability,
        answer: { ok: false, error: { code: "forbidden" } },
      });
    }
  });
});

const usedIn = (id: string) => administer("listRoutinesUsingExercise", { id });

describe("the routines that use a system exercise", () => {
  test("lists the active system ones by name, marking those on an older meaning", async () => {
    const LUNGE = ctx.ids.next();
    await ctx.seed((tx) =>
      writeSeedExercises(tx, [{ ...recorded, id: LUNGE, name: "Test lunge", ownerId: null }], now),
    );
    const older = await made("Zigzag legs", using(LUNGE));
    const retired = await made("Retired legs", using(LUNGE));
    await administer("retireSystemRoutine", { id: retired.id, expectedVersion: 1 });
    await made("Without it");
    await asUser("createRoutine", {
      id: ctx.ids.next(),
      name: "Private legs",
      steps: using(LUNGE),
    });
    const exercise = await value(
      z.looseObject({ activityCategory: z.object({ id: z.string() }) }),
      asUser("getExercise", { id: LUNGE }),
    );

    expect(await usedIn(LUNGE)).toEqual({
      ok: true,
      value: {
        items: [{ id: older.id, name: "Zigzag legs", hasOlderMeaning: false }],
      },
    });

    await administer("editSystemExercise", {
      id: LUNGE,
      name: "Test lunge",
      activityCategoryId: exercise.activityCategory.id,
      equipmentRequirement: { kind: "none" },
      performanceFields: ["repetitions", "load"],
      expectedVersion: 1,
    });
    const steps = [{ ...build.exercise(LUNGE, 1, { repetitions: reps(8) }), exerciseVersion: 2 }];
    const current = await made("Again legs", steps);

    expect(await usedIn(LUNGE)).toEqual({
      ok: true,
      value: {
        items: [
          { id: current.id, name: "Again legs", hasOlderMeaning: false },
          { id: older.id, name: "Zigzag legs", hasOlderMeaning: true },
        ],
      },
    });
  });

  test("keep it once it is retired, marked, and can still be saved", async () => {
    const STEP_UP = ctx.ids.next();
    await ctx.seed((tx) =>
      writeSeedExercises(
        tx,
        [{ ...recorded, id: STEP_UP, name: "Test step-up", ownerId: null }],
        now,
      ),
    );
    const routine = await made("Step day", using(STEP_UP));
    const mine = await value(
      routineOutput,
      asUser("createRoutine", { id: ctx.ids.next(), name: "My steps", steps: using(STEP_UP) }),
    );

    expect(
      await administer("retireSystemExercise", { id: STEP_UP, expectedVersion: 1 }),
    ).toMatchObject({ ok: true });

    for (const { id, steps } of [routine, mine]) {
      expect(await asUser("getRoutine", { id })).toMatchObject({
        ok: true,
        value: { steps, version: 1, ready: true, hasRetiredExercise: true },
      });
    }
    expect((await value(listed, administer("listSystemRoutines", {}))).items).toContainEqual(
      expect.objectContaining({ id: routine.id, hasRetiredExercise: true }),
    );
    // Only Wellkin's: nothing says the user's own uses it.
    expect(await usedIn(STEP_UP)).toEqual({
      ok: true,
      value: { items: [{ id: routine.id, name: "Step day", hasOlderMeaning: false }] },
    });
    const [step] = routine.steps;
    if (step?.kind !== "exercise") throw new Error("The routine holds the exercise");
    const kept = { ...build.exercise(STEP_UP, 2, { repetitions: reps(8) }), id: step.id };
    expect(
      await administer("editSystemRoutine", {
        id: routine.id,
        name: "Step day, renamed",
        steps: [kept],
        expectedVersion: 1,
      }),
    ).toMatchObject({ ok: true, value: { version: 2, hasRetiredExercise: true } });
  });

  test("answers for a system exercise only", async () => {
    expect(await usedIn(MINE)).toMatchObject({ ok: false, error: { code: "not_found" } });
  });
});
