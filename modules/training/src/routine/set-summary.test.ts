import { describe, expect, test } from "vitest";
import { kilograms, reps, seconds, stepBuilder, type StepInput } from "../seed/routine-steps.ts";
import { withMeanings } from "./adopted-meaning.ts";
import { type ExerciseStep, routineStepsInput, StepKind } from "./routine-document.ts";
import { hasOwnSets, numberedSets, recoveryBetweenSets, workingRuns } from "./set-summary.ts";

const EXERCISE = "01963d40-0000-7000-8000-000000000201";
let ids = 0;
const build = stepBuilder(() => `01963d40-0000-7000-8000-${String(++ids).padStart(12, "0")}`);
const stored = (step: StepInput): ExerciseStep => {
  const [only] = withMeanings(routineStepsInput.parse([step]), () => undefined);
  if (only?.kind !== StepKind.Exercise) throw new Error("Not an exercise step");
  return only;
};
const FIVE = { repetitions: reps(5), load: kilograms(80) };
const THREE = { repetitions: reps(3), load: kilograms(90) };

describe("sets summed up", () => {
  test("identical sets are one run, with their recovery", () => {
    const step = stored(build.exercise(EXERCISE, 3, FIVE, { recovery: seconds(90) }));
    expect(workingRuns(step)).toEqual([{ count: 3, targets: FIVE }]);
    expect(recoveryBetweenSets(step)).toEqual({ time: seconds(90), note: null });
    expect(hasOwnSets(step)).toBe(false);
  });

  test("targets stated in another order are the same", () => {
    const step = stored(
      build.exerciseBySet(EXERCISE, [
        build.set(FIVE),
        build.set({ load: kilograms(80), repetitions: reps(5) }),
      ]),
    );
    expect(hasOwnSets(step)).toBe(false);
  });

  test("runs keep the sets' order and leave warm-up sets out", () => {
    const step = stored(
      build.exerciseBySet(EXERCISE, [
        build.set({ repetitions: reps(8) }, { warmUp: true, recovery: seconds(60) }),
        build.set(FIVE, { recovery: seconds(120) }),
        build.set(FIVE, { recovery: seconds(120) }),
        build.set(THREE, { recovery: seconds(120) }),
        build.set(FIVE),
      ]),
    );
    expect(workingRuns(step).map(({ count, targets }) => [count, targets])).toEqual([
      [2, FIVE],
      [1, THREE],
      [1, FIVE],
    ]);
    expect(recoveryBetweenSets(step)).toBe("varies");
    expect(numberedSets(step).map(({ set, number }) => [set.kind, number])).toEqual([
      ["warm_up", 1],
      ["working", 1],
      ["working", 2],
      ["working", 3],
      ["working", 4],
    ]);
  });

  test("the same recovery on each set but the last does not vary", () => {
    const step = stored(
      build.exerciseBySet(EXERCISE, [
        build.set(FIVE, { recovery: seconds(60) }),
        build.set(FIVE, { recovery: seconds(60) }),
        build.set(FIVE),
      ]),
    );
    expect(recoveryBetweenSets(step)).toEqual({ time: seconds(60), note: null });
    expect(hasOwnSets(step)).toBe(false);
  });

  test("a set's note makes the sets worth opening", () => {
    const step = stored(
      build.exerciseBySet(EXERCISE, [build.set(FIVE, { note: "Slowly." }), build.set(FIVE)]),
    );
    expect(hasOwnSets(step)).toBe(true);
  });
});
