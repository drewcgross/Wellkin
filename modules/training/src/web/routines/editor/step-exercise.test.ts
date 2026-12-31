import { describe, expect, test } from "vitest";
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
import { editUndoably, exerciseAt, opened, undoLast } from "./editor-state.ts";
import { inputOf, type RoutineDraft } from "./routine-draft.ts";
import { adoptCurrent, takeExercise, valuesAtStake } from "./step-exercise.ts";
import { addExercise, type AdoptedExercise, END } from "./step-operations.ts";
import { keepText } from "./unusable-text.ts";

/** Another exercise recording what the squat does, one side at a time. */
const LUNGE: AdoptedExercise = {
  ...SQUAT,
  id: nextId(),
  version: 2,
  laterality: "unilateral",
};

const targetsAt = (draft: RoutineDraft, stepId: string) =>
  exerciseAt(draft, stepId)?.sets.map(({ targets }) => targets);
const fields = (values: { field: string }[]) => values.map(({ field }) => field);

const squat = (repetitions: number, load: number) => ({
  repetitions: reps(repetitions),
  load: kilograms(load),
  "reps-in-reserve": inReserve(2),
});

describe("replacing a step's exercise", () => {
  test("keeps the sets, their notes and recovery, and the targets that mean the same", () => {
    const draft = draftWith({
      ...build.exerciseBySet(SQUAT.id, [
        build.set(squat(10, 40), { warmUp: true, recovery: minutes(2), note: "Slow." }),
        build.set(squat(8, 80)),
      ]),
      note: "Heels down.",
    });
    const id = idAt(draft.steps, 0);
    const next = takeExercise(draft, id, LUNGE);
    const before = exerciseAt(draft, id);
    // A repetition of one side isn't one of both.
    expect(exerciseAt(next, id)).toEqual({
      ...before,
      exerciseId: LUNGE.id,
      meaning: { ...before?.meaning, laterality: "unilateral" },
      sets: before?.sets.map((set) => {
        const { repetitions: _, ...targets } = set.targets;
        return { ...set, targets };
      }),
    });
    expect(inputOf(next).steps[0]).toMatchObject({ exerciseId: LUNGE.id, exerciseVersion: 2 });
  });

  test("lists what goes, once for each set it was typed in, and leaves the rest unsaid", () => {
    const draft = draftWith(
      build.series(2, [build.member(SQUAT.id, [squat(10, 40), squat(8, 40)])]),
    );
    const [series] = draft.steps;
    const id = series?.kind === "series" ? idAt(series.steps, 0) : "";
    const { removed, changed } = valuesAtStake(draft, id, LUNGE);
    expect(removed).toEqual([{ field: "repetitions", values: [squat(10, 40), squat(8, 40)] }]);
    expect(changed).toEqual([]);
    // Alike again, the rounds are edited together.
    expect(takeExercise(draft, id, LUNGE).steps[0]).toMatchObject({
      steps: [{ prescription: { targets: { load: kilograms(40) } } }],
    });
  });

  test("text that couldn't be used goes with its target's meaning, and is listed as typed", () => {
    const draft = draftWith(build.exercise(SQUAT.id, 1, { load: kilograms(80) }));
    const step = exerciseAt(draft, idAt(draft.steps, 0));
    const [set] = step?.sets ?? [];
    const typed = ["repetitions", "load"].reduce(
      (was, field) => keepText(was, `${set?.id}.targets.${field}`, "8x"),
      draft,
    );
    const id = step?.id ?? "";
    expect(valuesAtStake(typed, id, LUNGE).removed).toEqual([
      { field: "repetitions", values: ["8x"] },
    ]);
    expect(Object.keys(takeExercise(typed, id, LUNGE).unusable)).toEqual([
      `${set?.id}.targets.load`,
    ]);
  });
});

describe("taking an exercise as it is now", () => {
  const LONG_AND_FAST = { distance: meters(400), pace: secondsPerKilometer(240, 260) };

  test("keeps every number it still records, and lists those that count something else", () => {
    const draft = draftWith(build.exercise(SQUAT.id, 3, squat(8, 40)));
    const id = idAt(draft.steps, 0);
    const now = { ...SQUAT, version: 5, loadBasis: "per_implement" } as const;
    const { removed, changed } = valuesAtStake(draft, id, now);
    expect([fields(removed), fields(changed)]).toEqual([[], ["load"]]);
    const next = takeExercise(draft, id, now);
    expect(targetsAt(next, id)).toEqual(targetsAt(draft, id));
    expect(exerciseAt(next, id)?.meaning.loadBasis).toBe("per_implement");
    expect(next.versions).toEqual({ [id]: 5 });
  });

  test("a pace goes with the distance it is recorded with", () => {
    const draft = draftWith(build.exercise(RUN.id, 1, LONG_AND_FAST));
    const id = idAt(draft.steps, 0);
    const now = { ...RUN, version: 5, performanceFields: ["duration"], distanceScale: null };
    expect(fields(valuesAtStake(draft, id, now).removed)).toEqual(["distance", "pace"]);
    expect(targetsAt(takeExercise(draft, id, now), id)).toEqual([{}]);
  });

  test("Undo brings back what it removed, text that couldn't be used too", () => {
    const saved = draftWith(build.exercise(PLANK.id, 2, { hold: seconds(40) }));
    const step = exerciseAt(saved, idAt(saved.steps, 0));
    const id = step?.id ?? "";
    const draft = keepText(saved, `${step?.sets[1]?.id}.targets.hold`, "1:7");
    const now = { ...PLANK, version: 5, performanceFields: ["repetitions"] };
    const taken = editUndoably(opened(saved, draft), (was) => takeExercise(was, id, now), {
      done: "Updated",
    });
    expect(targetsAt(taken.draft, id)).toEqual([{}, {}]);
    expect(taken.draft.unusable).toEqual({});
    expect(undoLast(taken).draft).toBe(draft);
  });
});

const twoAdded = () => {
  const saved = draftWith(build.exercise(SQUAT.id, 1, { load: kilograms(80) }));
  const plain = addExercise(saved, SQUAT, END, nextId);
  const loaded = addExercise(plain.draft, SQUAT, END, nextId);
  const draft = {
    ...loaded.draft,
    steps: loaded.draft.steps.map((step) =>
      step.id === loaded.id && step.kind === "exercise"
        ? { ...step, sets: step.sets.map((set) => ({ ...set, targets: squat(8, 40) })) }
        : step,
    ),
  };
  return { draft, plain: plain.id, loaded: loaded.id };
};

describe("an exercise that changed since a step for it was added", () => {
  const now = { ...SQUAT, version: 5, performanceFields: ["repetitions", "reps-in-reserve"] };
  test("is taken by the new steps that lose nothing typed, and by no other", () => {
    const { draft, plain, loaded } = twoAdded();
    const next = adoptCurrent(draft, now);
    expect(next.versions).toEqual({ [plain]: 5, [loaded]: SQUAT.version });
    expect(next.steps[0]).toBe(draft.steps[0]);
    expect(next.steps[2]).toBe(draft.steps[2]);
    expect(exerciseAt(next, plain)?.meaning.performanceFields).toEqual(now.performanceFields);
  });
});
