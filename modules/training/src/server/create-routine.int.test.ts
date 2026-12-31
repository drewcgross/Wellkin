import { createTestContext } from "@wellkin/core/testing";
import { describe, expect, test } from "vitest";
import { trainingServer } from "../../server.ts";
import {
  inReserve,
  kilograms,
  meters,
  minutes,
  reps,
  seconds,
  secondsPerKilometer,
  stepBuilder,
  type StepInput,
  toFailure,
} from "../seed/routine-steps.ts";
import { deleteSeedExercise, writeSeedExercises } from "../seed/write-exercises.ts";
import { routineOutput } from "./routine-output.ts";

const ctx = await createTestContext({ modules: [trainingServer] });
const me = await ctx.createUser();
const someoneElse = await ctx.createUser();
const now = new Date("2026-02-01T08:00:00Z");

const SQUAT = ctx.ids.next();
const RUN = ctx.ids.next();
const PLANK = ctx.ids.next();
const OLD = ctx.ids.next();
const THEIRS = ctx.ids.next();
const DOOMED = ctx.ids.next();
const system = { ownerId: null, activity: "strength", equipment: { kind: "none" } } as const;
await ctx.seed((tx) =>
  writeSeedExercises(
    tx,
    [
      {
        ...system,
        id: SQUAT,
        name: "Test squat",
        performanceFields: ["repetitions", "load", "reps-in-reserve"],
      },
      {
        ...system,
        id: RUN,
        name: "Test run",
        activity: "cardio",
        performanceFields: ["distance", "duration"],
        distanceScale: "long",
      },
      { ...system, id: PLANK, name: "Test plank", performanceFields: ["hold"] },
      { ...system, id: OLD, name: "Old", performanceFields: ["repetitions"], retiredAt: now },
      { ...system, id: DOOMED, name: "Doomed", performanceFields: ["repetitions"] },
      { ...system, id: THEIRS, name: "Theirs", ownerId: someoneElse.id, performanceFields: [] },
    ],
    now,
  ),
);

const invoke = (id: string, input: object, userId = me.id) =>
  ctx.dispatcher.invoke(id, input, ctx.as.user(userId));
const build = stepBuilder(() => ctx.ids.next());

/** `steps` with every exercise at version 1, as an editor that just read them sends them. */
const adopting = (steps: readonly StepInput[]): StepInput[] =>
  steps.map((step) =>
    step.kind === "series"
      ? {
          ...step,
          steps: step.steps.map((member) =>
            member.kind === "exercise" ? { ...member, exerciseVersion: 1 } : member,
          ),
        }
      : step.kind === "exercise"
        ? { ...step, exerciseVersion: 1 }
        : step,
  );
const create = (steps: readonly StepInput[], more: object = {}) =>
  invoke("modules.training.createRoutine", {
    id: ctx.ids.next(),
    name: "Leg day",
    steps: adopting(steps),
    ...more,
  });
async function created(steps: readonly StepInput[]) {
  const result = await create(steps);
  if (!result.ok) throw new Error(JSON.stringify(result.error));
  return routineOutput.parse(result.value);
}

describe("saving a routine", () => {
  test("needs only a name; without steps it is saved, not ready to use", async () => {
    expect(
      await invoke("modules.training.createRoutine", { id: ctx.ids.next(), name: "  Leg day " }),
    ).toMatchObject({
      ok: true,
      meta: { outcome: "created" },
      value: {
        name: "Leg day",
        origin: "private",
        level: null,
        description: null,
        note: null,
        steps: [],
        exercises: [],
        ready: false,
        version: 1,
      },
    });
  });

  test("keeps every step kind, set, target, recovery and note as they were sent", async () => {
    const warmUpSet = build.set(
      { repetitions: reps(8), load: kilograms(40) },
      { warmUp: true, recovery: seconds(60) },
    );
    const topSet = build.set(
      { repetitions: reps(3, 5), load: kilograms(82.5), "reps-in-reserve": inReserve(0) },
      { note: "Stop if your back rounds." },
    );
    const steps = [
      build.warmUp(minutes(5, 8), "Easy bike."),
      build.exerciseBySet(SQUAT, [warmUpSet, topSet], { note: "Slow down." }),
      build.rest(),
      build.instruction("Fill your bottle."),
      build.series(
        3,
        [
          build.member(PLANK, { hold: toFailure }),
          build.rest(seconds(15)),
          build.member(SQUAT, [
            { load: kilograms(60) },
            { load: kilograms(60) },
            { load: kilograms(70) },
          ]),
        ],
        { recovery: seconds(90, 120), note: "Stay close to the rack." },
      ),
      build.exercise(RUN, 1, { duration: minutes(20), pace: secondsPerKilometer(330, 360) }),
      build.cooldown(minutes(5)),
    ];
    const routine = await created(steps);
    expect(routine.ready).toBe(true);
    expect(routine.steps.map(({ id, kind }) => ({ id, kind }))).toEqual(
      steps.map(({ id, kind }) => ({ id, kind })),
    );
    expect(routine.steps[1]).toMatchObject({
      exerciseId: SQUAT,
      meaning: {
        performanceFields: ["repetitions", "load", "reps-in-reserve"],
        laterality: "bilateral",
        loadBasis: "total",
        distanceScale: null,
      },
      note: "Slow down.",
      recoveryPer: "set",
      recovery: null,
      sets: [
        {
          id: warmUpSet.id,
          kind: "warm_up",
          targets: {
            repetitions: { kind: "fixed", value: { value: 8, unit: "count" } },
            load: { kind: "fixed", value: { value: 40, unit: "kg" } },
          },
          recovery: { time: { kind: "fixed", value: { value: 60_000, unit: "ms" } }, note: null },
        },
        {
          id: topSet.id,
          kind: "working",
          targets: {
            repetitions: { kind: "range", low: { value: 3 }, high: { value: 5 } },
            load: { value: { value: 82.5, unit: "kg" } },
            // Zero in reserve was chosen; it isn't a missing target.
            "reps-in-reserve": { value: { value: 0 } },
          },
          recovery: null,
          note: "Stop if your back rounds.",
        },
      ],
    });
    expect(routine.steps[2]).toMatchObject({ kind: "rest", time: null, note: null });
    expect(routine.steps[4]).toMatchObject({
      rounds: 3,
      note: "Stay close to the rack.",
      recovery: { time: { kind: "range", low: { value: 90_000 }, high: { value: 120_000 } } },
      steps: [
        { prescription: { per: "every_round", targets: { hold: { kind: "to_failure" } } } },
        { kind: "rest" },
        {
          prescription: {
            per: "by_round",
            rounds: [{}, {}, { load: { value: { value: 70, unit: "kg" } } }],
          },
        },
      ],
    });
    expect(routine.steps[5]).toMatchObject({
      sets: [{ targets: { pace: { low: { value: 330_000, unit: "ms-per-km" } } } }],
    });
    expect(routine.exercises.map(({ id, name, state }) => [id, name, state])).toEqual([
      [SQUAT, "Test squat", "current"],
      [PLANK, "Test plank", "current"],
      [RUN, "Test run", "current"],
    ]);
    // Read back, it is what the save returned.
    expect(await invoke("modules.training.getRoutine", { id: routine.id })).toMatchObject({
      ok: true,
      value: routine,
    });
  });

  test("a target left out stays absent, never zero", async () => {
    const routine = await created([build.exercise(SQUAT, 1, { repetitions: reps(5) })]);
    const [step] = routine.steps;
    expect(step?.kind === "exercise" && Object.keys(step.sets[0]?.targets ?? {})).toEqual([
      "repetitions",
    ]);
  });

  const set = build.set({ repetitions: reps(5) });
  const first = build.set({}, { recovery: seconds(60) });
  test.each<[string, StepInput[], string, string]>([
    [
      "a range whose ends are equal",
      [build.exerciseBySet(SQUAT, [{ ...set, targets: { repetitions: reps(8, 8) } }])],
      `${set.id}.targets.repetitions`,
      "not_a_range",
    ],
    [
      "a range that runs down",
      [build.exerciseBySet(SQUAT, [{ ...set, targets: { load: kilograms(80, 60) } }])],
      `${set.id}.targets.load`,
      "not_a_range",
    ],
    [
      "to failure with reps in reserve",
      [
        build.exerciseBySet(SQUAT, [
          { ...set, targets: { repetitions: toFailure, "reps-in-reserve": inReserve(1) } },
        ]),
      ],
      `${set.id}.targets.reps-in-reserve`,
      "with_failure",
    ],
    [
      "a distance and a duration together",
      [
        build.exerciseBySet(RUN, [
          { ...set, targets: { distance: meters(5000), duration: minutes(30) } },
        ]),
      ],
      `${set.id}.targets.duration`,
      "with_distance",
    ],
    [
      "a target the exercise doesn't record",
      [build.exerciseBySet(RUN, [{ ...set, targets: { load: kilograms(5) } }])],
      `${set.id}.targets.load`,
      "not_recorded",
    ],
    [
      "a pace on an exercise without distance",
      [build.exerciseBySet(SQUAT, [{ ...set, targets: { pace: secondsPerKilometer(300) } }])],
      `${set.id}.targets.pace`,
      "not_recorded",
    ],
    [
      "part of a repetition",
      [build.exerciseBySet(SQUAT, [{ ...set, targets: { repetitions: reps(2.5) } }])],
      `${set.id}.targets.repetitions`,
      "not_whole_number",
    ],
    [
      "a load beyond the field's limits",
      [build.exerciseBySet(SQUAT, [{ ...set, targets: { load: kilograms(1001) } }])],
      `${set.id}.targets.load`,
      "outside_limits",
    ],
    [
      "a recovery after the last set",
      [build.exerciseBySet(SQUAT, [first])],
      `${first.id}.recovery`,
      "after_last_set",
    ],
    ["one id on two sets", [build.exerciseBySet(SQUAT, [set, set])], `${set.id}.id`, "repeated"],
  ])("refuses %s", async (_, steps, field, rule) => {
    expect(await create(steps)).toMatchObject({
      ok: false,
      error: { code: "rule_violation", details: { violations: [{ field, rule }] } },
    });
  });

  test("refuses rounds below one, and targets by round that aren't one a round", async () => {
    const none = build.series(0, [build.member(SQUAT)]);
    expect(await create([none])).toMatchObject({
      error: {
        details: { violations: [{ field: `${none.id}.rounds`, rule: "outside_limits" }] },
      },
    });
    const member = build.member(SQUAT, [{}, {}]);
    expect(await create([build.series(3, [member])])).toMatchObject({
      error: {
        details: { violations: [{ field: `${member.id}.rounds`, rule: "not_every_round" }] },
      },
    });
  });

  test("refuses a series, a warm-up or a cooldown inside a series", async () => {
    for (const nested of [build.series(2, []), build.warmUp(), build.cooldown()]) {
      const series = { ...build.series(2, []), steps: [nested] };
      expect(
        await invoke("modules.training.createRoutine", {
          id: ctx.ids.next(),
          name: "Nested",
          steps: [series],
        }),
      ).toMatchObject({ ok: false, error: { code: "invalid_input" } });
    }
  });

  test("uses only exercises the user can see and that are still offered", async () => {
    for (const [exerciseId, rule] of [
      [THEIRS, "unknown"],
      [ctx.ids.next(), "unknown"],
      [OLD, "retired"],
    ] as const) {
      const step = build.exercise(exerciseId, 1);
      expect(await create([step])).toMatchObject({
        ok: false,
        error: {
          code: "rule_violation",
          details: { violations: [{ field: `${step.id}.exerciseId`, rule }] },
        },
      });
    }
  });

  test("an edit can't add an exercise its owner can't see", async () => {
    const { id } = await created([build.exercise(SQUAT, 1)]);
    const theirs = build.exercise(THEIRS, 1);
    expect(
      await invoke("modules.training.editRoutine", {
        id,
        expectedVersion: 1,
        name: "Leg day",
        steps: adopting([theirs]),
      }),
    ).toMatchObject({
      ok: false,
      error: {
        code: "rule_violation",
        details: { violations: [{ field: `${theirs.id}.exerciseId`, rule: "unknown" }] },
      },
    });
    expect(await invoke("modules.training.getRoutine", { id })).toMatchObject({
      value: { version: 1, steps: [{ exerciseId: SQUAT }] },
    });
  });

  test("a retry creates it once; other content under the id conflicts, another user finds nothing", async () => {
    const input = {
      id: ctx.ids.next(),
      name: "Leg day",
      steps: adopting([build.exercise(SQUAT, 3, { repetitions: reps(5) })]),
    };
    const made = await invoke("modules.training.createRoutine", input);
    expect(made).toMatchObject({ ok: true, meta: { outcome: "created" } });
    expect(await invoke("modules.training.createRoutine", input)).toEqual({
      ...made,
      meta: { outcome: "replayed" },
    });
    expect(
      await invoke("modules.training.createRoutine", { ...input, name: "Arm day" }),
    ).toMatchObject({ ok: false, error: { code: "conflict" } });
    expect(await invoke("modules.training.createRoutine", input, someoneElse.id)).toMatchObject({
      ok: false,
      error: { code: "not_found" },
    });
  });
});

describe("the meaning a step adopts", () => {
  const LUNGE = ctx.ids.next();
  const define = (performanceFields: string[], expectedVersion?: number) => {
    const exercise = { id: LUNGE, name: "Test lunge", performanceFields };
    return expectedVersion === undefined
      ? invoke("modules.training.createExercise", exercise)
      : invoke("modules.training.editExercise", { ...exercise, expectedVersion });
  };

  test("is kept through later saves of other things, until the step adopts the current one", async () => {
    await define(["repetitions", "load"]);
    const step = build.exercise(LUNGE, 1, { load: kilograms(20) });
    const routine = await created([step]);
    await define(["repetitions"], 1);

    const edit = (expectedVersion: number, steps: StepInput[]) =>
      invoke("modules.training.editRoutine", {
        id: routine.id,
        name: "Renamed",
        steps,
        expectedVersion,
      });
    expect(await edit(1, [step])).toMatchObject({
      ok: true,
      value: {
        version: 2,
        steps: [{ meaning: { performanceFields: ["repetitions", "load"], loadBasis: "total" } }],
      },
    });
    // The version the author saw is no longer the exercise's.
    expect(await edit(2, adopting([step]))).toMatchObject({
      ok: false,
      error: { code: "conflict" },
    });
    const again = build.exercise(LUNGE, 1);
    expect(await edit(2, [{ ...again, id: step.id, exerciseVersion: 2 }])).toMatchObject({
      ok: true,
      value: { steps: [{ meaning: { performanceFields: ["repetitions"], loadBasis: null } }] },
    });
  });

  test("a step of a removed exercise stays readable, and can be saved again", async () => {
    const step = build.exercise(DOOMED, 1, { repetitions: reps(5) });
    const routine = await created([step]);
    await ctx.seed((tx) => deleteSeedExercise(tx, DOOMED, now));
    expect(
      await invoke("modules.training.editRoutine", {
        id: routine.id,
        name: "Still here",
        steps: [step],
        expectedVersion: 1,
      }),
    ).toMatchObject({
      ok: true,
      value: {
        steps: [{ sets: [{ targets: { repetitions: { value: { value: 5 } } } }] }],
        exercises: [{ id: DOOMED, state: "removed", name: null }],
      },
    });
  });

  test("a step new to the routine says which version of its exercise it adopts", async () => {
    const step = build.exercise(SQUAT, 1);
    expect(
      await invoke("modules.training.createRoutine", {
        id: ctx.ids.next(),
        name: "No version",
        steps: [step],
      }),
    ).toMatchObject({
      error: {
        details: { violations: [{ field: `${step.id}.exerciseVersion`, rule: "required" }] },
      },
    });
  });
});
