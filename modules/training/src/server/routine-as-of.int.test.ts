import type { Clock } from "@wellkin/core/server";
import { createTestContext } from "@wellkin/core/testing";
import { expect, test } from "vitest";
import { trainingServer } from "../../server.ts";
import { kilograms, minutes, reps, seconds, stepBuilder } from "../seed/routine-steps.ts";
import { deleteSeedRoutine } from "../seed/write-routines.ts";
import { routineOutput } from "./routine-output.ts";

// The clock is moved on between writes, so history stamps each save with its own time.
let now = new Date("2026-01-01T08:00:00Z");
const clock: Clock = { now: () => new Date(now) };
const ctx = await createTestContext({ modules: [trainingServer], clock });
const me = await ctx.createUser();
const someoneElse = await ctx.createUser();
const build = stepBuilder(() => ctx.ids.next());

async function saved(capability: string, input: object) {
  const result = await ctx.dispatcher.invoke(
    `modules.training.${capability}`,
    input,
    ctx.as.user(me.id),
  );
  if (!result.ok) throw new Error(JSON.stringify(result.error));
  return result.value;
}
const asOf = (id: string, instant: string, userId = me.id) =>
  ctx.dispatcher.invoke(
    "modules.training.getRoutineAsOf",
    { id, at: instant },
    ctx.as.user(userId),
  );

const exerciseId = ctx.ids.next();
const id = ctx.ids.next();

test("each save is one snapshot, and reading as of a time gives back the whole routine", async () => {
  await saved("createExercise", {
    id: exerciseId,
    name: "Squat",
    performanceFields: ["repetitions", "load"],
  });
  const squats = build.exercise(
    exerciseId,
    3,
    { repetitions: reps(5), load: kilograms(80) },
    { recovery: seconds(90), note: "Brace." },
  );
  const steps = [
    build.warmUp(minutes(5)),
    { ...squats, exerciseVersion: 1 },
    build.series(2, [], { note: "To fill in." }),
  ];
  now = new Date("2026-02-01T08:00:00Z");
  const first = routineOutput.parse(
    await saved("createRoutine", { id, name: "Legs", note: "Eat first.", steps }),
  );
  now = new Date("2026-02-02T08:00:00Z");
  const second = routineOutput.parse(
    await saved("editRoutine", {
      id,
      name: "Leg day",
      level: "beginner",
      steps: [squats],
      expectedVersion: 1,
    }),
  );

  expect(await asOf(id, "2026-01-31T00:00:00Z")).toMatchObject({
    ok: false,
    error: { code: "not_found" },
  });
  expect(await asOf(id, "2026-02-01T12:00:00Z")).toMatchObject({ ok: true, value: first });
  expect(await asOf(id, "2026-02-03T00:00:00Z")).toMatchObject({ ok: true, value: second });
  expect(second.version).toBe(2);
  // Moved, the step is still the same step.
  expect(second.steps[0]?.id).toBe(first.steps[1]?.id);
});

test("the past keeps the meaning its sets were written for, once the step adopts another", async () => {
  const lunge = { id: ctx.ids.next(), name: "Lunge" };
  await saved("createExercise", { ...lunge, performanceFields: ["repetitions", "load"] });
  const routine = { id: ctx.ids.next(), name: "Lunges" };
  const loaded = build.exercise(lunge.id, 1, { load: kilograms(20) });
  now = new Date("2026-03-01T08:00:00Z");
  const first = routineOutput.parse(
    await saved("createRoutine", { ...routine, steps: [{ ...loaded, exerciseVersion: 1 }] }),
  );
  now = new Date("2026-03-02T08:00:00Z");
  await saved("editExercise", { ...lunge, performanceFields: ["repetitions"], expectedVersion: 1 });
  now = new Date("2026-03-03T08:00:00Z");
  const counted = build.exercise(lunge.id, 1, { repetitions: reps(8) });
  const second = routineOutput.parse(
    await saved("editRoutine", {
      ...routine,
      steps: [{ ...counted, id: loaded.id, exerciseVersion: 2 }],
      expectedVersion: 1,
    }),
  );

  expect(first.steps).toMatchObject([
    { meaning: { performanceFields: ["repetitions", "load"], loadBasis: "total" } },
  ]);
  expect(second.steps).toMatchObject([
    { meaning: { performanceFields: ["repetitions"], loadBasis: null } },
  ]);
  for (const before of ["2026-03-01T12:00:00Z", "2026-03-02T12:00:00Z"]) {
    expect(await asOf(routine.id, before)).toMatchObject({
      ok: true,
      value: { version: 1, steps: first.steps },
    });
  }
  expect(await asOf(routine.id, "2026-03-03T12:00:00Z")).toMatchObject({
    ok: true,
    value: { version: 2, steps: second.steps },
  });
});

test("only its owner reads its past, and no one once it was removed", async () => {
  const hidden = { ok: false, error: { code: "not_found" } };
  expect(await asOf(id, "2026-02-03T00:00:00Z", someoneElse.id)).toMatchObject(hidden);
  await ctx.seed((tx) => deleteSeedRoutine(tx, id, now));
  expect(await asOf(id, "2026-02-03T00:00:00Z")).toMatchObject(hidden);
});
