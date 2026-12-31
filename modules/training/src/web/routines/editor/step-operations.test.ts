import { describe, expect, test } from "vitest";
import { exercisesIn, routineStepsInput, StepKind } from "../../../routine/routine-document.ts";
import { stepViolations } from "../../../routine/routine-rules.ts";
import {
  inReserve,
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
  adoptCurrent,
  canMoveStep,
  duplicateStep,
  END,
  exercisesOfStep,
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

  test("a copy follows its step, takes the exercise as it is now and drops what it can't aim at", () => {
    const draft = draftWith(
      build.exercise(SQUAT.id, 2, { repetitions: reps(5), "reps-in-reserve": inReserve(2) }),
      build.rest(seconds(60)),
    );
    const id = idAt(draft.steps, 0);
    expect(exercisesOfStep(draft, id)).toEqual([SQUAT.id]);
    const now = { ...SQUAT, version: 9, performanceFields: ["repetitions", "load"] };
    const copied = duplicateStep(draft, id, new Map([[now.id, now]]), nextId);
    expect(copied?.draft.steps[1]).toMatchObject({
      id: copied?.id,
      meaning: { performanceFields: ["repetitions", "load"] },
    });
    expect(inputOf(copied?.draft ?? draft).steps[1]).toMatchObject({
      exerciseVersion: 9,
      sets: [{ targets: { repetitions: reps(5) } }, { targets: { repetitions: reps(5) } }],
    });
    expect(copied?.draft.steps[0]).toBe(draft.steps[0]);
  });

  test("a copied series is a new one throughout, and can be saved", () => {
    const draft = everyKind();
    const id = idAt(draft.steps, 4);
    const current = new Map([RUN, PLANK].map((exercise) => [exercise.id, exercise]));
    const copied = duplicateStep(draft, id, current, nextId);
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

  test("an exercise that changed is adopted by the steps not saved yet, and only those", () => {
    const saved = draftWith(build.exercise(SQUAT.id, 1, { load: kilograms(80) }));
    const added = addExercise(saved, SQUAT, END, nextId);
    const now = { ...SQUAT, version: 5, performanceFields: ["repetitions"] };
    const next = adoptCurrent(added.draft, now);
    expect(next.steps[0]).toBe(saved.steps[0]);
    expect(next.versions).toEqual({ [added.id]: 5 });
    expect(next.steps[1]).toMatchObject({ meaning: { performanceFields: ["repetitions"] } });
  });

  test("a series member not saved yet adopts it too, dropping what is no longer recorded", () => {
    const draft = everyKind();
    const id = idAt(draft.steps, 4);
    const copied = duplicateStep(draft, id, new Map([RUN, PLANK].map((e) => [e.id, e])), nextId);
    const next = adoptCurrent(copied?.draft ?? draft, {
      ...RUN,
      version: 6,
      performanceFields: ["duration"],
    });
    expect(next.steps[5]).toMatchObject({
      steps: [{ prescription: { targets: {} } }, {}, {}],
    });
    expect(next.steps[4]).toBe(draft.steps[4]);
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
