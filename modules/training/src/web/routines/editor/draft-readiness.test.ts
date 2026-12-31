import { describe, expect, test } from "vitest";
import { NOTE_MAX, type Recovery, StepKind } from "../../../routine/routine-document.ts";
import { routineInput } from "../../../routine/routine-input.ts";
import { minutes, reps } from "../../../seed/routine-steps.ts";
import { blockedBy, toFix } from "./draft-readiness.ts";
import { build, draftWith, idAt, nextId, SQUAT } from "./draft.fixtures.ts";
import { edit, editUndoably, inSeries, inStep, opened, undoLast } from "./editor-state.ts";
import { inputOf, type RoutineDraft, sameDraft } from "./routine-draft.ts";
import { changeRoundRecovery } from "./series-operations.ts";
import { resizeRounds } from "./series-rounds.ts";
import { changeRecoveryAfter, changeSharedRecovery, removeSet, resize } from "./set-operations.ts";
import { duplicateStep } from "./step-operations.ts";
import { recoveryField, recoveryNoteField } from "./unusable-text.ts";

const EIGHT = { repetitions: reps(8) };
const BROKEN: [string, Recovery, (id: string) => string][] = [
  ["a note too long", { time: minutes(2), note: "a".repeat(NOTE_MAX + 1) }, recoveryNoteField],
  ["a time too long", { time: minutes(25 * 60), note: null }, recoveryField],
];

/** The recovery sent for the step at `index`: its own, or its first set's. */
const sentRecovery = (draft: RoutineDraft, index: number): unknown => {
  const step = inputOf(draft).steps[index];
  if (step?.kind === StepKind.Exercise && step.recoveryPer === "set") return step.sets[0]?.recovery;
  return step !== undefined && "recovery" in step ? step.recovery : undefined;
};

/** An exercise of 3 sets with `recovery` between them, and what gives it another number. */
const threeSets = (recovery: Recovery) => {
  const draft = draftWith(build.exercise(SQUAT.id, 3, EIGHT));
  const id = idAt(draft.steps, 0);
  const state = edit(
    opened<string>(draft),
    inStep(id, (step) => changeSharedRecovery(step, recovery)),
  );
  const sized = (from: typeof state, count: number) =>
    edit(
      from,
      inStep(id, (step) => resize(step, count, nextId)),
    );
  return { state, id, sized };
};

describe("the recovery between sets, once there is one set", () => {
  test.each(BROKEN)("%s neither blocks the save nor is sent", (_, recovery) => {
    const { state, sized } = threeSets(recovery);
    expect(blockedBy(state.draft)).not.toBeNull();
    const { draft } = sized(state, 1);
    expect(blockedBy(draft)).toBeNull();
    expect(sentRecovery(draft, 0)).toBeNull();
    expect(routineInput.safeParse(inputOf(draft)).success).toBe(true);
  });

  test.each(BROKEN)("%s is back, still to be put right, with more sets", (_, recovery) => {
    const { state, sized } = threeSets(recovery);
    const { draft } = sized(sized(state, 1), 3);
    expect(sentRecovery(draft, 0)).toEqual(recovery);
    expect(blockedBy(draft)).toBe(blockedBy(state.draft));
  });

  test.each(BROKEN)("%s is back with Undo", (_, recovery) => {
    const { state, id, sized } = threeSets(recovery);
    const two = sized(state, 2);
    const one = editUndoably(
      two,
      inStep(id, (step) => removeSet(step, idAt(step.sets, 1))),
      { done: "Removed" },
    );
    expect(blockedBy(one.draft)).toBeNull();
    expect(blockedBy(undoLast(one).draft)).toBe(blockedBy(state.draft));
  });
});

// The page shows it for one round too, so it is sent, and has to be put right where it stands.
test.each(BROKEN)("in a series of one round, %s blocks the save", (_, recovery, fieldOf) => {
  const draft = draftWith(build.series(3, [build.member(SQUAT.id, EIGHT)]));
  const id = idAt(draft.steps, 0);
  const one = edit(
    opened<string>(draft),
    inSeries(id, (series) => resizeRounds(changeRoundRecovery(series, recovery), 1)),
  );
  expect(blockedBy(one.draft)).toBe(fieldOf(id));
  expect(sentRecovery(one.draft, 0)).toEqual(recovery);
});

const sentOf = (draft: RoutineDraft) => [0, 1, 2].map((index) => sentRecovery(draft, index));

describe("a recovery whose note is only spaces", () => {
  const saved = draftWith(
    build.exercise(SQUAT.id, 2, EIGHT),
    build.series(2, [build.member(SQUAT.id, EIGHT)]),
    build.exercise(SQUAT.id, 2, EIGHT),
  );
  const [shared, series, own] = [0, 1, 2].map((index) => idAt(saved.steps, index));
  /** `saved` with `change` made to each recovery there is. */
  const changed = (change: Partial<Recovery>): RoutineDraft =>
    [
      inStep(shared ?? "", (step) => changeSharedRecovery(step, change)),
      inSeries(series ?? "", (step) => changeRoundRecovery(step, change)),
      inStep(own ?? "", (step) => changeRecoveryAfter(step, idAt(step.sets, 0), change)),
    ].reduce((draft, make) => make(draft), saved);

  test("is none, with no time", () => {
    expect(sentOf(changed({ note: "  " }))).toEqual([null, null, null]);
  });

  test("keeps its time, and is no change from having no note", () => {
    const time = minutes(1);
    const typed = changed({ time, note: "  " });
    expect(sentOf(typed)).toEqual(Array.from({ length: 3 }, () => ({ time, note: null })));
    expect(sameDraft(typed, changed({ time }))).toBe(true);
  });
});

test("too many steps and too many sets are both listed", () => {
  const draft = draftWith(...Array.from({ length: 100 }, () => build.exercise(SQUAT.id, 5, EIGHT)));
  const over = duplicateStep(draft, idAt(draft.steps, 0), nextId)?.draft ?? draft;
  expect(toFix(over).map(({ part }) => part)).toEqual(["tooManySteps", "tooManySets"]);
});
