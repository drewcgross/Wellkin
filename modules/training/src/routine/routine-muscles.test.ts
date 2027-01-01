import { describe, expect, test } from "vitest";
import { reps, type StepInput, stepBuilder } from "../seed/routine-steps.ts";
import { ActivityKind } from "./activity-kind.ts";
import { withMeanings } from "./adopted-meaning.ts";
import { routineStepsInput } from "./routine-document.ts";
import { type MusclesOfExercise, musclesOf } from "./routine-muscles.ts";

let made = 0;
const nextId = () => `01963d40-0000-7000-8001-${String((made += 1)).padStart(12, "0")}`;
const build = stepBuilder(nextId);

const BENCH = nextId();
const ROW = nextId();
const CURL = nextId();
const STRETCH = nextId();
const CALVES = nextId();
const BOXING = nextId();
const ROPE = nextId();
const GONE = nextId();

const exercise = (
  primary: string[],
  secondary: string[] = [],
  activityKind: ActivityKind | null = ActivityKind.Strength,
): MusclesOfExercise => ({ activityKind, muscleGroups: { primary, secondary } });

const EXERCISES = new Map([
  [BENCH, exercise(["chest", "triceps"], ["shoulders"])],
  [ROW, exercise(["upper-back", "lats"], ["biceps", "shoulders"])],
  [CURL, exercise(["biceps"], ["forearms"])],
  [STRETCH, exercise(["hip-flexors"], ["quadriceps"], ActivityKind.Mobility)],
  [CALVES, exercise([], ["calves"])],
  [BOXING, exercise([], [], ActivityKind.Other)],
  [ROPE, exercise(["calves"], [], ActivityKind.Cardio)],
]);

const of = (...steps: StepInput[]) =>
  musclesOf(
    withMeanings(routineStepsInput.parse(steps), () => ({
      performanceFields: [],
      laterality: "bilateral",
      loadBasis: null,
      distanceScale: null,
    })),
    (id) => EXERCISES.get(id),
  );

const targets = { repetitions: reps(8) };

describe("the muscles a routine works", () => {
  test("counts working sets by primary muscle, most first, ties head to foot", () => {
    expect(of(build.exercise(BENCH, 2, targets), build.exercise(ROW, 3, targets)).primary).toEqual([
      { id: "upper-back", sets: 3 },
      { id: "lats", sets: 3 },
      { id: "chest", sets: 2 },
      { id: "triceps", sets: 2 },
    ]);
  });

  test("a series counts one set a round, and an exercise used twice adds up", () => {
    const steps = [
      build.exercise(CURL, 2, targets),
      build.series(4, [build.member(CURL, targets), build.member(BENCH, targets)]),
    ];
    expect(of(...steps).primary).toEqual([
      { id: "biceps", sets: 6 },
      { id: "chest", sets: 4 },
      { id: "triceps", sets: 4 },
    ]);
  });

  test("warm-up sets don't count, though their muscle is still primary", () => {
    const warmUps = build.exerciseBySet(CURL, [build.set(targets, { warmUp: true })]);
    const both = build.exerciseBySet(BENCH, [
      build.set(targets, { warmUp: true }),
      build.set(targets),
    ]);
    expect(of(warmUps, both).primary).toEqual([
      { id: "chest", sets: 1 },
      { id: "triceps", sets: 1 },
      { id: "biceps", sets: 0 },
    ]);
  });

  test("sets are counted once by the primary muscles they work together", () => {
    const muscles = of(
      build.exercise(BENCH, 2, targets),
      build.exercise(CURL, 3, targets),
      build.exercise(CALVES, 4, targets),
      build.series(2, [build.member(BENCH, targets)]),
      build.exerciseBySet(ROW, [build.set(targets, { warmUp: true })]),
    );
    expect(muscles.primarySets).toEqual([
      { ids: ["chest", "triceps"], sets: 4 },
      { ids: ["biceps"], sets: 3 },
    ]);
  });

  test("a muscle is secondary only when no exercise has it as primary, head to foot", () => {
    const muscles = of(build.exercise(ROW, 1, targets), build.exercise(CURL, 1, targets));
    expect(muscles.primary.map(({ id }) => id)).toContain("biceps");
    expect(muscles.secondary).toEqual(["shoulders", "forearms"]);
  });

  test("an exercise without muscle information is unspecified, once, never worked as none", () => {
    const muscles = of(
      build.exercise(BOXING, 3, targets),
      build.exercise(CALVES, 1, targets),
      build.exercise(GONE, 1, targets),
      build.exercise(BOXING, 1, targets),
    );
    expect(muscles).toEqual({
      stretches: false,
      primary: [],
      primarySets: [],
      secondary: ["calves"],
      unspecified: [BOXING, GONE],
      uncounted: [],
    });
  });

  test("an exercise with only warm-up sets is uncounted, unless it has working sets elsewhere", () => {
    const warmUp = (id: string) => build.exerciseBySet(id, [build.set(targets, { warmUp: true })]);
    const muscles = of(
      warmUp(BENCH),
      warmUp(ROW),
      warmUp(CALVES),
      build.series(2, [build.member(ROW, targets)]),
    );
    expect(muscles.uncounted).toEqual([BENCH, CALVES]);
  });

  test("cardio done in one go has no working sets, though its muscle is still primary", () => {
    const warmedUp = build.exerciseBySet(ROPE, [
      build.set(targets, { warmUp: true }),
      build.set(targets),
    ]);
    for (const once of [build.exercise(ROPE, 1, targets), warmedUp]) {
      expect(of(once)).toMatchObject({
        primary: [{ id: "calves", sets: 0 }],
        primarySets: [],
        uncounted: [ROPE],
      });
    }
  });

  test("cardio in several sets or in the rounds of a series counts them", () => {
    const muscles = of(
      build.exercise(ROPE, 1, targets),
      build.exercise(ROPE, 3, targets),
      build.series(5, [build.member(ROPE, targets)]),
    );
    expect(muscles.primary).toEqual([{ id: "calves", sets: 8 }]);
    expect(muscles.uncounted).toEqual([]);
  });

  test("every exercise of a routine that only stretches is uncounted", () => {
    const stretch = build.exercise(STRETCH, 2, targets);
    expect(of(stretch).uncounted).toEqual([STRETCH]);
    expect(of(stretch, build.exercise(CURL, 1, targets)).uncounted).toEqual([]);
  });

  test("a routine of mobility alone stretches its muscles", () => {
    const stretch = () => build.exercise(STRETCH, 2, targets);
    expect(of(stretch()).stretches).toBe(true);
    expect(of(stretch(), build.exercise(GONE, 1, targets)).stretches).toBe(true);
    expect(of(stretch(), build.exercise(CURL, 1, targets)).stretches).toBe(false);
    expect(of().stretches).toBe(false);
  });
});
