import { describe, expect, test } from "vitest";
import { exercisesIn, routineStepsInput, StepKind } from "../../../routine/routine-document.ts";
import { stepViolations } from "../../../routine/routine-rules.ts";
import {
  kilograms,
  meters,
  minutes,
  reps,
  seconds,
  secondsPerKilometer,
} from "../../../seed/routine-steps.ts";
import { build, draftWith, idAt, nextId, PLANK, RUN, SQUAT } from "./draft.fixtures.ts";
import { inputOf, sameDraft } from "./routine-draft.ts";
import {
  addExercise,
  addSupporting,
  canMoveStep,
  duplicateStep,
  END,
  moveStep,
  removeStep,
} from "./step-operations.ts";
import type { DraftStep } from "./draft-steps.ts";

const kindsOf = (steps: readonly DraftStep[]) => steps.map(({ kind }) => kind);

/** Every kind of step, with what only a series or cardio states. */
const everyKind = () =>
  draftWith(
    build.warmUp(minutes(5), "Easy row"),
    build.exercise(SQUAT.id, 3, { repetitions: reps(5), load: kilograms(80) }),
    build.rest(seconds(90)),
    build.instruction("Set up the bench."),
    build.series(3, [
      build.member(RUN.id, { distance: meters(400), pace: secondsPerKilometer(240, 260) }),
      build.member(PLANK.id, [{ hold: seconds(30) }, { hold: seconds(40) }, { hold: seconds(50) }]),
      build.rest(seconds(30)),
    ]),
    build.cooldown(),
  );

describe("steps of a draft", () => {
  test("what a draft sends of steps nobody touched is what was stored, with no version", () => {
    const draft = everyKind();
    const { steps } = inputOf(draft);
    expect(steps).toEqual(
      routineStepsInput.parse(
        JSON.parse(
          JSON.stringify(draft.steps, (key, value: unknown) =>
            key === "meaning" ? undefined : value,
          ),
        ),
      ),
    );
    expect(exercisesIn(steps).some((step) => "exerciseVersion" in step)).toBe(false);
  });

  test("an exercise is added at the end, or after a step, with the version shown", () => {
    const draft = draftWith(build.exercise(SQUAT.id, 1), build.rest(seconds(60)));
    const first = idAt(draft.steps, 0);
    const atEnd = addExercise(draft, PLANK, END, nextId);
    expect(atEnd.draft.steps[2]).toMatchObject({ id: atEnd.id, exerciseId: PLANK.id });
    const after = addExercise(draft, PLANK, { kind: "after", stepId: first }, nextId);
    expect(after.draft.steps[1]).toMatchObject({ id: after.id, exerciseId: PLANK.id });
    expect(inputOf(after.draft).steps[1]).toMatchObject({ exerciseVersion: PLANK.version });
    expect(inputOf(after.draft).steps[0]).not.toHaveProperty("exerciseVersion");
  });

  test("a new strength step has three sets with nothing filled in, a cardio one a single effort", () => {
    const strength = addExercise(draftWith(), SQUAT, END, nextId).draft.steps[0];
    expect(strength).toMatchObject({
      sets: [{ targets: {} }, { targets: {} }, { targets: {} }],
      recovery: null,
    });
    expect(addExercise(draftWith(), RUN, END, nextId).draft.steps[0]).toMatchObject({
      sets: [{ targets: {} }],
    });
  });

  test("any kind of step moves, and never past an end", () => {
    const draft = everyKind();
    const series = idAt(draft.steps, 4);
    const up = moveStep(draft, series, -1);
    expect(kindsOf(up.steps)).toEqual([
      "warm_up",
      "exercise",
      "rest",
      "series",
      "instruction",
      "cooldown",
    ]);
    expect(up.steps[3]).toBe(draft.steps[4]);
    const first = idAt(draft.steps, 0);
    expect(canMoveStep(draft, first, -1)).toBe(false);
    expect(moveStep(draft, first, -1)).toBe(draft);
  });

  test("a step is removed", () => {
    const draft = everyKind();
    expect(kindsOf(removeStep(draft, idAt(draft.steps, 4)).steps)).not.toContain("series");
  });

  test("a copy follows its step with what that adopted, and names the saved step it is from", () => {
    const draft = draftWith(build.exercise(SQUAT.id, 2, { repetitions: reps(5) }));
    const [saved] = draft.steps;
    const id = idAt(draft.steps, 0);
    const first = duplicateStep(draft, id, nextId);
    const second = first && duplicateStep(first.draft, first.id, nextId);
    if (!second || saved?.kind !== StepKind.Exercise) throw new Error("Nothing was copied");
    expect(second.draft.steps.map((step) => step.id)).toEqual([id, first.id, second.id]);
    for (const copy of second.draft.steps.slice(1)) {
      expect(copy).toMatchObject({
        meaning: saved.meaning,
        sets: saved.sets.map(({ targets }) => ({ targets })),
      });
    }
    // Whatever becomes of the steps between, a copy of a copy goes back to the saved one.
    const { steps } = inputOf(removeStep(removeStep(second.draft, first.id), id));
    expect(steps).toMatchObject([{ id: second.id, copiedFrom: id }]);
    expect(steps[0]).not.toHaveProperty("exerciseVersion");
  });

  test("a copy of a step not saved yet adopts the version that one does", () => {
    const added = addExercise(draftWith(), PLANK, END, nextId);
    const copied = duplicateStep(added.draft, added.id, nextId);
    expect(inputOf(copied?.draft ?? added.draft).steps[1]).toMatchObject({
      exerciseVersion: PLANK.version,
    });
  });

  test("a copied series is a new one throughout, and can be saved", () => {
    const draft = everyKind();
    const id = idAt(draft.steps, 4);
    const copied = duplicateStep(draft, id, nextId);
    expect(stepViolations(copied?.draft.steps ?? [])).toEqual([]);
    expect(copied?.draft.steps[5]).toMatchObject({
      rounds: 3,
      steps: [
        {
          prescription: {
            targets: { distance: meters(400), pace: secondsPerKilometer(240, 260) },
          },
        },
        {
          prescription: {
            rounds: [{ hold: seconds(30) }, { hold: seconds(40) }, { hold: seconds(50) }],
          },
        },
        { time: seconds(30) },
      ],
    });
  });

  test("a warm-up, cooldown, rest or instruction is added at the end, empty", () => {
    const before = draftWith(build.exercise(SQUAT.id, 1));
    const warmUp = addSupporting(before, StepKind.WarmUp, nextId);
    const { draft, id } = addSupporting(warmUp.draft, StepKind.Instruction, nextId);
    expect(draft.steps.slice(1)).toEqual([
      { id: warmUp.id, kind: "warm_up", time: null, note: null },
      { id, kind: "instruction", text: null },
    ]);
  });

  test("two drafts are the same when they would save the same", () => {
    const draft = draftWith(build.exercise(SQUAT.id, 2));
    const step = idAt(draft.steps, 0);
    expect(sameDraft(draft, { ...draft, aims: { [step]: "to_failure" } })).toBe(true);
    expect(sameDraft(draft, { ...draft, note: "  " })).toBe(true);
    expect(sameDraft(draft, { ...draft, name: "Legs" })).toBe(false);
    expect(sameDraft(draft, { ...draft, unusable: { [`${step}.sets`]: "x" } })).toBe(false);
  });
});
