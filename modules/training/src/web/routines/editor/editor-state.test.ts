import { describe, expect, test } from "vitest";
import { inReserve, kilograms, minutes, reps, toFailure } from "../../../seed/routine-steps.ts";
import { asExercise, build, draftWith, idAt, nextId, PLANK, RUN, SQUAT } from "./draft.fixtures.ts";
import type { DraftStep } from "./draft-steps.ts";
import { blockedBy, leftToDo, toFix } from "./draft-readiness.ts";
import {
  discarded,
  edit,
  editUndoably,
  inStep,
  isDirty,
  opened,
  undoLast,
} from "./editor-state.ts";
import { Aim, withAim } from "./set-aim.ts";
import { changeTargets, removeSet, resize, withTarget } from "./set-operations.ts";
import { removeStep } from "./step-operations.ts";
import {
  areSetsOwn,
  keepText,
  noteField,
  recoveryField,
  setsField,
  targetFieldName,
  timeField,
} from "./unusable-text.ts";

const start = () => {
  const state = opened<string>(
    draftWith(build.exercise(SQUAT.id, 3, { repetitions: reps(5), load: kilograms(80) })),
  );
  const step = asExercise(state.draft.steps[0]);
  return {
    state,
    step,
    first: idAt(step.sets, 0),
    second: idAt(step.sets, 1),
    third: idAt(step.sets, 2),
  };
};

/** `step` with more written in it than it takes. */
const lengthen = (step: DraftStep): DraftStep =>
  step.kind === "warm_up"
    ? { ...step, note: "a".repeat(501) }
    : step.kind === "instruction"
      ? { ...step, text: "b".repeat(2001) }
      : step;

const NONE_REMOVED = () => false;

describe("Undo", () => {
  test("takes back the last removal, and only until the next change", () => {
    const { state, step } = start();
    const removed = editUndoably(state, (draft) => removeStep(draft, step.id), { done: "Removed" });
    expect(removed.undo?.done).toBe("Removed");
    expect(undoLast(removed)).toMatchObject({ draft: state.draft, undo: null, generation: 1 });
    const renamed = edit(removed, (draft) => ({ ...draft, name: "Legs" }));
    expect(renamed.undo).toBeNull();
    expect(undoLast(renamed)).toBe(renamed);
  });

  test("gives a removed set its unusable text back, exactly as typed", () => {
    const { state, step, second } = start();
    const field = recoveryField(second);
    const typed = edit(state, (draft) => keepText(draft, field, " 90 secnds"));
    const removed = editUndoably(
      typed,
      inStep(step.id, (each) => removeSet(each, second)),
      {
        done: "Set removed",
      },
    );
    expect(removed.draft.unusable).toEqual({});
    expect(undoLast(removed).draft.unusable).toEqual({ [field]: " 90 secnds" });
  });

  test("nothing changed is no change: the Undo on offer stays", () => {
    const { state, step } = start();
    const removed = editUndoably(state, (draft) => removeStep(draft, step.id), { done: "Removed" });
    expect(edit(removed, (draft) => draft)).toBe(removed);
  });

  test("discarding goes back to what is saved, with nothing to undo", () => {
    const { state, step } = start();
    const removed = editUndoably(state, (draft) => removeStep(draft, step.id), { done: "Removed" });
    expect(isDirty(removed)).toBe(true);
    const back = discarded(removed);
    expect(isDirty(back)).toBe(false);
    expect(back).toMatchObject({ undo: null, generation: 1 });
  });
});

describe("text that can't be used", () => {
  test("goes with the field it was typed in, and stays while that is there", () => {
    const { state, step, first, third } = start();
    const load = targetFieldName(third, "load");
    const reserve = targetFieldName(first, "reps-in-reserve");
    const typed = edit(state, (draft) =>
      keepText(keepText(draft, load, "eighty"), reserve, "lots"),
    );
    const shorter = edit(
      typed,
      inStep(step.id, (each) => resize(each, 2, nextId)),
    );
    expect(shorter.draft.unusable).toEqual({ [reserve]: "lots" });
    const failure = edit(
      shorter,
      inStep(step.id, (each) =>
        changeTargets(each, first, (targets) =>
          withAim(targets, Aim.ToFailure, step.meaning.performanceFields),
        ),
      ),
    );
    expect(failure.draft.unusable).toEqual({});
  });

  test("in a later set keeps the sets apart, so its field can be reached", () => {
    const { step, first, second } = start();
    expect(areSetsOwn(step, { [targetFieldName(first, "load")]: "x" })).toBe(false);
    expect(areSetsOwn(step, { [targetFieldName(second, "load")]: "x" })).toBe(true);
    expect(areSetsOwn(step, { [setsField(step)]: "x" })).toBe(false);
  });
});

describe("what is left to do", () => {
  test("lists the name, each value to fix once, then what is missing", () => {
    const { state, step, first } = start();
    const everySet = edit(
      state,
      inStep(step.id, (each) =>
        changeTargets(each, null, (targets) => withTarget(targets, "load", kilograms(5000))),
      ),
    );
    const draft = {
      ...keepText(everySet.draft, recoveryField(first), "soon"),
      name: " ",
      steps: [...everySet.draft.steps, ...draftWith(build.series(2, [])).steps],
    };
    expect(
      leftToDo(draft, NONE_REMOVED).map((item) =>
        item.kind === "value" ? [item.part, item.field] : item.kind,
      ),
    ).toEqual([
      "name",
      ["recovery", recoveryField(first)],
      ["load", targetFieldName(first, "load")],
      "emptySeries",
    ]);
  });

  test("an exercise that was removed is listed, though the draft can be saved", () => {
    const draft = draftWith(
      build.exercise(RUN.id, 1),
      build.series(2, [build.member(RUN.id), build.rest(), build.member(PLANK.id)]),
    );
    const [, series] = draft.steps;
    const plank = series?.kind === "series" ? idAt(series.steps, 2) : "";
    expect(leftToDo(draft, (id) => id === PLANK.id)).toEqual([
      { kind: "removedExercise", stepId: plank, number: 2, member: 1 },
    ]);
    expect(blockedBy(draft)).toBeNull();
  });

  test("text that is too long is listed, and stops a save", () => {
    const draft = draftWith(build.exercise(SQUAT.id, 1));
    const id = idAt(draft.steps, 0);
    const long = {
      ...draft,
      description: "a".repeat(2001),
      steps: draft.steps.map((step) => ({ ...step, note: "b".repeat(501) })),
    };
    expect(toFix(long).map(({ field, part }) => [field, part])).toEqual([
      ["description", "description"],
      [noteField(id), "note"],
    ]);
    expect(blockedBy(long)).toBe("description");
    expect(blockedBy({ ...draft, name: "é".repeat(100) })).toBeNull();
    expect(blockedBy({ ...draft, name: "é".repeat(101) })).toBe("name");
  });

  test("a target, time or recovery left out is never listed; an instruction not written is", () => {
    const run = build.exercise(RUN.id, 1);
    const ready = [build.warmUp(), run, build.rest(), build.cooldown(), build.instruction("Go")];
    expect(leftToDo(draftWith(...ready), NONE_REMOVED)).toEqual([]);
    expect(leftToDo(draftWith(run, build.instruction()), NONE_REMOVED)).toMatchObject([
      { kind: "emptyInstruction" },
    ]);
  });

  test("a supporting step's time, note and words can each need fixing", () => {
    const written = draftWith(
      build.exercise(SQUAT.id, 1),
      build.warmUp(minutes(25 * 60)),
      build.instruction("Set up"),
      build.rest(),
    );
    const draft = { ...written, steps: written.steps.map(lengthen) };
    const [warmUp, instruction, rest] = [1, 2, 3].map((index) => idAt(draft.steps, index));
    const state = edit(opened(draft), (now) => keepText(now, timeField(`${rest}`), "a while"));
    expect(toFix(state.draft).map(({ field, part }) => [field, part])).toEqual([
      [`${warmUp}.time`, "time"],
      [`${warmUp}.note`, "note"],
      [`${instruction}.text`, "text"],
      [`${rest}.time`, "time"],
    ]);
    const removed = edit(state, (now) => removeStep(now, `${rest}`));
    expect(removed.draft.unusable).toEqual({});
  });

  test("a set to failure drops its reps in reserve, so nothing is left to fix", () => {
    const targets = { repetitions: reps(8), "reps-in-reserve": inReserve(1) };
    const next = withAim(targets, Aim.ToFailure, SQUAT.performanceFields);
    expect(next).toEqual({ repetitions: toFailure });
    expect(toFix(draftWith(build.exercise(SQUAT.id, 2, next)))).toEqual([]);
  });
});
