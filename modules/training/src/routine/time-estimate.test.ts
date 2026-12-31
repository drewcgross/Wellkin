import { describe, expect, test } from "vitest";
import {
  kilograms,
  meters,
  minutes,
  reps,
  type StepInput,
  seconds,
  secondsPerKilometer,
  stepBuilder,
  toFailure,
} from "../seed/routine-steps.ts";
import { withMeanings } from "./adopted-meaning.ts";
import { routineStepsInput } from "./routine-document.ts";
import { shownTime, timeOf } from "./time-estimate.ts";

const BOTH = "01963d40-0000-7000-8000-000000000501";
const EACH_SIDE = "01963d40-0000-7000-8000-000000000502";

let made = 0;
const build = stepBuilder(() => `01963d40-0000-7000-8001-${String((made += 1)).padStart(12, "0")}`);

const stored = (steps: StepInput[]) =>
  withMeanings(routineStepsInput.parse(steps), ({ exerciseId }) => ({
    performanceFields: [],
    laterality: exerciseId === EACH_SIDE ? "unilateral" : "bilateral",
    loadBasis: null,
    distanceScale: null,
  }));

/** The routine's shortest and longest totals in seconds, and whether any part is estimated. */
const totalOf = (...steps: StepInput[]) => {
  const total = timeOf(stored(steps));
  return total && [total.low.value / 1000, total.high.value / 1000, total.estimated];
};

describe("what each part of a routine takes", () => {
  test("a rep is 5 seconds", () => {
    expect(totalOf(build.exercise(BOTH, 1, { repetitions: reps(8) }))).toEqual([40, 40, true]);
  });

  test("a range of reps gives the shortest and the longest", () => {
    expect(totalOf(build.exercise(BOTH, 1, { repetitions: reps(8, 12) }))).toEqual([40, 60, true]);
  });

  test("a set to failure is 60 seconds, of reps or a hold", () => {
    expect(totalOf(build.exercise(BOTH, 1, { repetitions: toFailure }))).toEqual([60, 60, true]);
    expect(totalOf(build.exercise(BOTH, 1, { hold: toFailure }))).toEqual([60, 60, true]);
  });

  test("a hold or a timed exercise is its own time", () => {
    expect(totalOf(build.exercise(BOTH, 1, { hold: seconds(45) }))).toEqual([45, 45, false]);
    expect(totalOf(build.exercise(BOTH, 1, { duration: minutes(20, 25) }))).toEqual([
      1200,
      1500,
      false,
    ]);
  });

  test("a set's own time counts even beside its reps", () => {
    const both = { duration: seconds(40), repetitions: reps(20) };
    expect(totalOf(build.exercise(BOTH, 1, both))).toEqual([40, 40, false]);
  });

  test("a distance with a pace is the time it takes", () => {
    const paced = { distance: meters(5000), pace: secondsPerKilometer(300, 330) };
    expect(totalOf(build.exercise(BOTH, 1, paced))).toEqual([1500, 1650, true]);
  });

  test("an exercise done on each side counts twice", () => {
    expect(totalOf(build.exercise(EACH_SIDE, 1, { repetitions: reps(10) }))).toEqual([
      100,
      100,
      true,
    ]);
    expect(totalOf(build.exercise(EACH_SIDE, 1, { hold: seconds(30) }))).toEqual([60, 60, false]);
  });

  test("a warm-up, a cooldown and a rest are their own time, and an instruction takes none", () => {
    expect(
      totalOf(
        build.warmUp(minutes(5)),
        build.exercise(BOTH, 1, { duration: minutes(1) }),
        build.rest(seconds(90)),
        build.instruction("Fill the bottles."),
        build.cooldown(minutes(5, 10)),
      ),
    ).toEqual([750, 1050, false]);
  });
});

describe("recovery", () => {
  test("counts between sets, never after the last", () => {
    expect(
      totalOf(build.exercise(BOTH, 3, { hold: seconds(30) }, { recovery: seconds(60, 90) })),
    ).toEqual([210, 270, false]);
  });

  test("counts between sets that each state their own, warm-up sets included", () => {
    expect(
      totalOf(
        build.exerciseBySet(BOTH, [
          build.set({ repetitions: reps(10) }, { warmUp: true, recovery: seconds(60) }),
          build.set({ repetitions: reps(5) }, { recovery: seconds(120) }),
          build.set({ repetitions: reps(5) }),
        ]),
      ),
    ).toEqual([280, 280, true]);
  });

  test("counts between rounds, never after the last", () => {
    expect(
      totalOf(
        build.series(3, [build.member(BOTH, { hold: seconds(20) })], { recovery: seconds(40) }),
      ),
    ).toEqual([140, 140, false]);
  });

  test("that isn't stated adds nothing", () => {
    expect(totalOf(build.exercise(BOTH, 2, { hold: seconds(30) }))).toEqual([60, 60, false]);
  });
});

describe("a series", () => {
  test("counts everything in it once a round", () => {
    const series = build.series(4, [
      build.member(BOTH, { repetitions: reps(10) }),
      build.member(EACH_SIDE, { hold: seconds(15) }),
    ]);
    series.steps.push(build.rest(seconds(20)));
    expect(totalOf(series)).toEqual([400, 400, true]);
  });

  test("adds up each round's own targets", () => {
    const byRound = [
      { repetitions: reps(12) },
      { repetitions: reps(10) },
      { repetitions: reps(8) },
    ];
    expect(totalOf(build.series(3, [build.member(BOTH, byRound)]))).toEqual([150, 150, true]);
  });
});

const timed = () => build.exercise(BOTH, 1, { duration: minutes(10) });

describe("a routine with no time to count somewhere has no estimate", () => {
  test.each([
    ["an exercise", () => build.exercise(BOTH, 3, { load: kilograms(20) })],
    ["a distance without a pace", () => build.exercise(BOTH, 1, { distance: meters(5000) })],
    [
      "a distance at a pace of zero",
      () => build.exercise(BOTH, 1, { distance: meters(5000), pace: secondsPerKilometer(0, 300) }),
    ],
    [
      "one set of several",
      () => build.exerciseBySet(BOTH, [build.set({ repetitions: reps(5) }), build.set({})]),
    ],
    [
      "one round of several",
      () => build.series(2, [build.member(BOTH, [{ repetitions: reps(5) }, {}])]),
    ],
    ["a warm-up", () => build.warmUp()],
    ["a cooldown", () => build.cooldown()],
    ["a rest", () => build.rest()],
    ["an empty series", () => build.series(3, [])],
  ])("%s", (_, step) => {
    expect(totalOf(timed(), step())).toBeNull();
  });

  test("nor has one without exercises", () => {
    expect(totalOf(build.warmUp(minutes(5)))).toBeNull();
    expect(totalOf()).toBeNull();
  });
});

const shown = (low: number, high: number, estimated: boolean) =>
  shownTime({
    low: { value: low * 60_000, unit: "ms" },
    high: { value: high * 60_000, unit: "ms" },
    estimated,
  });

describe("the time as it is shown", () => {
  test.each([
    { totals: [31, 34], minutes: [35, 35] },
    { totals: [32, 32], minutes: [30, 30] },
    { totals: [1, 1.5], minutes: [5, 5] },
    { totals: [41, 45.5], minutes: [45, 45] },
    { totals: [48, 58], minutes: [50, 60] },
    { totals: [2, 13], minutes: [5, 15] },
  ])(
    "an estimate of $totals minutes is about $minutes",
    ({ totals: [low = 0, high = 0], minutes: [from, to] }) => {
      expect(shown(low, high, true)).toEqual({ about: true, low: from, high: to });
    },
  );

  test("set times are shown exactly, not rounded to 5", () => {
    expect(shown(34, 34, false)).toEqual({ about: false, low: 34, high: 34 });
    expect(shown(35, 45, false)).toEqual({ about: false, low: 35, high: 45 });
    expect(shown(0.25, 1.5, false)).toEqual({ about: false, low: 0.25, high: 1.5 });
  });
});
