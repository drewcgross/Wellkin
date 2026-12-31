import { describe, expect, test } from "vitest";
import { kilograms, meters, reps } from "../../../seed/routine-steps.ts";
import { blockedBy } from "./draft-readiness.ts";
import { build, draftWith, idAt, nextId, RUN, SQUAT } from "./draft.fixtures.ts";
import {
  edit,
  editUndoably,
  type EditorState,
  exerciseAt,
  inSeries,
  inStep,
  opened,
  undoLast,
} from "./editor-state.ts";
import type { RoutineDraft } from "./routine-draft.ts";
import { moveIntoSeries, moveOutOfSeries } from "./series-operations.ts";
import { resizeRounds, roundId } from "./series-rounds.ts";
import { Aim, withAim } from "./set-aim.ts";
import { addSet, changeTargets } from "./set-operations.ts";
import { keepText, recoveryField, setsField, targetFieldName } from "./unusable-text.ts";

const EIGHT = { repetitions: reps(8), load: kilograms(60) };

/** An empty series of 3 rounds, then a squat of 3 sets, each with "abc" in the `fields` given. */
function start(fields: (step: { id: string; sets: { id: string }[] }) => string[]) {
  const made = draftWith(build.series(3, []), build.exercise(SQUAT.id, 3, EIGHT));
  const [seriesId, id] = [idAt(made.steps, 0), idAt(made.steps, 1)];
  const step = exerciseAt(made, id);
  if (step === undefined) throw new Error("No exercise");
  const draft = fields(step).reduce((was, field) => keepText(was, field, "abc"), {
    ...made,
    name: "Legs",
  });
  return { state: opened<string>(draft), draft, seriesId, id };
}

const undoably = (state: EditorState<string>, change: (draft: RoutineDraft) => RoutineDraft) =>
  editUndoably(state, change, { done: "Done" });

describe("text that can't be used, as its field goes", () => {
  test.each(["existing", "new"] as const)(
    "a recovery goes on moving into a series (%s), and comes back with Undo",
    (kind) => {
      const { state, draft, seriesId, id } = start(({ sets }) => [recoveryField(idAt(sets, 0))]);
      const to = { kind, id: kind === "new" ? nextId() : seriesId };
      const moved = undoably(state, (was) => moveIntoSeries(was, id, to));
      expect(moved.draft.unusable).toEqual({});
      expect(blockedBy(moved.draft)).toBeNull();
      expect(undoLast(moved).draft).toBe(draft);
    },
  );

  test("the number of sets goes on moving into a series, and stays gone outside it", () => {
    const { state, draft, seriesId, id } = start((step) => [setsField(step)]);
    const moved = undoably(state, (was) =>
      moveIntoSeries(was, id, { kind: "existing", id: seriesId }),
    );
    expect(moved.draft.unusable).toEqual({});
    expect(undoLast(moved).draft).toBe(draft);
    const out = undoably(moved, (was) => moveOutOfSeries(was, id, nextId));
    expect(blockedBy(out.draft)).toBeNull();
  });

  test("the number of sets goes once the sets differ, as they are edited one by one", () => {
    const { state, id } = start((step) => [setsField(step)]);
    const varied = edit(
      state,
      inStep(id, (step) =>
        addSet(
          changeTargets(step, step.sets[2]?.id ?? "", () => ({})),
          "working",
          nextId,
        ),
      ),
    );
    expect(varied.draft.unusable).toEqual({});
  });

  test("a target goes with the aim it was typed under", () => {
    const { state, id } = start(({ sets }) => [targetFieldName(idAt(sets, 0), "repetitions")]);
    const failing = edit(
      state,
      inStep(id, (step) =>
        changeTargets(step, null, (targets) =>
          withAim(targets, Aim.ToFailure, step.meaning.performanceFields),
        ),
      ),
    );
    expect(failing.draft.unusable).toEqual({});
  });

  test("a round that comes back starts without the text or the aim of the one that went", () => {
    const made = draftWith(build.series(3, [build.member(RUN.id, { distance: meters(400) })]));
    const [series] = made.steps;
    if (series?.kind !== "series") throw new Error("No series");
    const last = roundId(idAt(series.steps, 0), 2);
    const typed = {
      ...keepText(made, targetFieldName(last, "distance"), "far"),
      aims: { [last]: Aim.Duration },
    };
    const resized = (state: EditorState<string>, count: number) =>
      edit(
        state,
        inSeries(series.id, (was) => resizeRounds(was, count)),
      );
    const { draft } = resized(resized(opened<string>(typed), 2), 3);
    expect(draft).toMatchObject({ unusable: {}, aims: {} });
  });
});
