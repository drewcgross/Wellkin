import { describe, expect, test } from "vitest";
import { reps, seconds } from "../../../seed/routine-steps.ts";
import { asExercise, build, draftWith, idAt, nextId, PLANK, RUN, SQUAT } from "./draft.fixtures.ts";
import type { DraftSeries } from "./draft-steps.ts";
import { inStep } from "./editor-state.ts";
import type { RoutineDraft } from "./routine-draft.ts";
import {
  canAddAfter,
  canAddSet,
  canDuplicate,
  canMoveOut,
  canVaryRounds,
  fullOf,
  mostRounds,
  mostSets,
  roomIn,
  tooMuchIn,
} from "./routine-room.ts";
import { seriesToJoin } from "./series-operations.ts";
import { changeTargets } from "./set-operations.ts";
import { addExercise, END, fullAt } from "./step-operations.ts";

const EIGHT = { repetitions: reps(8) };
const holds = (...times: number[]) => times.map((time) => ({ hold: seconds(time) }));
/** Exercises that hold `count` sets between them, 50 at most in each. */
const setsOf = (count: number) =>
  Array.from({ length: Math.ceil(count / 50) }, (_, index) =>
    build.exercise(SQUAT.id, Math.min(50, count - index * 50), EIGHT),
  );
const rests = (count: number) => Array.from({ length: count }, () => build.rest());

/** The last step of `draft`, which the test knows is a series. */
function lastSeries(draft: RoutineDraft): DraftSeries {
  const step = draft.steps.at(-1);
  if (step?.kind !== "series") throw new Error("Not a series");
  return step;
}

describe("what a routine has room for", () => {
  test("counts a series exercise's rounds only where their targets are their own", () => {
    const draft = draftWith(
      ...setsOf(10),
      build.series(3, [build.member(RUN.id), build.member(PLANK.id, holds(30, 40, 50))]),
      build.rest(),
    );
    expect(roomIn(draft)).toEqual({ steps: 97, sets: 486 });
  });

  test("is none, not less, once there is too much", () => {
    const sets = draftWith(...setsOf(550));
    const draft = { ...sets, steps: [...sets.steps, ...draftWith(...rests(90)).steps] };
    expect(roomIn(draft)).toEqual({ steps: 0, sets: 0 });
    expect(tooMuchIn(draft)).toEqual(["steps", "sets"]);
    expect(tooMuchIn(draftWith(...setsOf(500), ...rests(90)))).toEqual([]);
  });

  test("full of steps, a series can still take an exercise, and one can replace another", () => {
    const draft = draftWith(...rests(99), build.series(2, [build.member(RUN.id)]));
    const series = lastSeries(draft);
    expect(fullAt(draft, END)).toBe("steps");
    expect(fullAt(draft, { kind: "series", seriesId: series.id })).toBeNull();
    expect(fullAt(draft, { kind: "replace", stepId: idAt(draft.steps, 0) })).toBeNull();
    expect(canAddAfter(draft, idAt(draft.steps, 0))).toBe(false);
    expect(canAddAfter(draft, idAt(series.steps, 0))).toBe(true);
    expect(canMoveOut(draft, idAt(series.steps, 0))).toBe(false);
  });

  test("full of sets, only what has none can be added or copied", () => {
    const draft = draftWith(...setsOf(500), build.rest());
    expect(fullOf(draft, { inSeries: true })).toBe("sets");
    expect(fullOf(draft, { inSeries: false })).toBe("sets");
    expect(draft.steps.map((step) => canDuplicate(draft, step))).toEqual([
      ...Array.from({ length: 10 }, () => false),
      true,
    ]);
  });
});

/** Whether an exercise of a series of 5 rounds can leave it, and can vary by round, beside `sets` sets. */
const leavesOrVaries = (sets: number) => {
  const draft = draftWith(...setsOf(sets), build.series(5, [build.member(RUN.id)]));
  const member = idAt(lastSeries(draft).steps, 0);
  return [canMoveOut(draft, member), canVaryRounds(draft, member)];
};

describe("with little room left for sets", () => {
  test("a step can have as many as there is room for", () => {
    const draft = draftWith(...setsOf(450), build.exercise(SQUAT.id, 45, EIGHT));
    const last = asExercise(draft.steps[9]);
    expect(mostSets(draft, last)).toBe(50);
    expect(canAddSet(draft, last)).toBe(true);
    const fuller = draftWith(...setsOf(450), ...setsOf(40), ...setsOf(5));
    expect(mostSets(fuller, asExercise(fuller.steps[10]))).toBe(10);
  });

  test("a new exercise has fewer sets", () => {
    const { draft } = addExercise(draftWith(...setsOf(499)), SQUAT, END, nextId);
    expect(asExercise(draft.steps.at(-1)).sets).toHaveLength(1);
    expect(roomIn(draft).sets).toBe(0);
  });

  test("a series can have as many rounds as its varied exercises leave", () => {
    const varied = draftWith(
      ...setsOf(490),
      build.series(2, [
        build.member(PLANK.id, holds(30, 40)),
        build.member(PLANK.id, holds(30, 40)),
      ]),
    );
    expect(mostRounds(varied, lastSeries(varied))).toBe(5);
    const alike = draftWith(...setsOf(499), build.series(2, [build.member(RUN.id)]));
    expect(mostRounds(alike, lastSeries(alike))).toBe(100);
  });

  test("an exercise leaves a series, or varies by round, only with room for each round", () => {
    expect(leavesOrVaries(495)).toEqual([true, true]);
    expect(leavesOrVaries(496)).toEqual([false, false]);
  });

  test("only a series whose rounds fit can be moved into", () => {
    const draft = draftWith(
      ...setsOf(490),
      build.exercise(SQUAT.id, 2, EIGHT),
      build.series(2, [build.member(RUN.id)]),
      build.series(20, [build.member(RUN.id)]),
    );
    const id = idAt(draft.steps, 10);
    const roundsOf = (each: RoutineDraft) => seriesToJoin(each, id).map(({ rounds }) => rounds);
    // Alike, its sets are one for every round.
    expect(roundsOf(draft)).toEqual([2, 20]);
    const varied = inStep(id, (step) =>
      changeTargets(step, idAt(step.sets, 1), () => ({ repetitions: reps(6) })),
    )(draft);
    expect(roundsOf(varied)).toEqual([2]);
  });
});
