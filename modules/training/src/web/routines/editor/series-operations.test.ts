import { describe, expect, test } from "vitest";
import { routineStepsInput, StepKind } from "../../../routine/routine-document.ts";
import { stepViolations } from "../../../routine/routine-rules.ts";
import { kilograms, meters, minutes, reps, seconds } from "../../../seed/routine-steps.ts";
import { brokenRules, toFix } from "./draft-readiness.ts";
import { build, draftWith, idAt, nextId, PLANK, RUN, SQUAT } from "./draft.fixtures.ts";
import {
  edit,
  editUndoably,
  exerciseAt,
  inSeries,
  inStep,
  opened,
  stepToUndo,
} from "./editor-state.ts";
import type { DraftTargets } from "./draft-steps.ts";
import { inputOf, type RoutineDraft, sameDraft } from "./routine-draft.ts";
import {
  addSeries,
  choicesFor,
  lostInSeries,
  lostOutOfSeries,
  moveIntoSeries,
  moveOutOfSeries,
  sameAsFirst,
  changeRoundRecovery,
} from "./series-operations.ts";
import { resizeRounds, roundId } from "./series-rounds.ts";
import { changeTargets } from "./set-operations.ts";
import {
  addExercise,
  canMoveStep,
  duplicateStep,
  moveStep,
  removeStep,
} from "./step-operations.ts";
import { seriesIn } from "./step-places.ts";
import { keepText } from "./unusable-text.ts";

const seriesAt = (draft: RoutineDraft, index = 0) => {
  const series = seriesIn(draft)[index];
  if (series === undefined) throw new Error(`No series at ${index}`);
  return series;
};

const memberOf = (draft: RoutineDraft, index = 0) => {
  const member = seriesAt(draft).steps[index];
  if (member === undefined) throw new Error(`No member at ${index}`);
  return member;
};

const prescriptionOf = (draft: RoutineDraft, index = 0) => {
  const member = memberOf(draft, index);
  if (member.kind !== StepKind.Exercise) throw new Error("Not an exercise");
  return member.prescription;
};

const exerciseIn = (draft: RoutineDraft, id: string) => {
  const step = exerciseAt(draft, id);
  if (step === undefined) throw new Error(`No exercise ${id}`);
  return step;
};

const EIGHT = { repetitions: reps(8), load: kilograms(60) };
const HEAVIER = { repetitions: reps(8), load: kilograms(65) };

/** A superset of 3 rounds: a squat and a plank, the same every round. */
const superset = () =>
  draftWith(
    build.series(3, [build.member(SQUAT.id, EIGHT), build.member(PLANK.id, { hold: seconds(30) })]),
  );

const vary = (draft: RoutineDraft, round: number, targets: DraftTargets) => {
  const { id } = memberOf(draft);
  return inStep(id, (step) => changeTargets(step, roundId(id, round), () => ({ ...targets })))(
    draft,
  );
};

describe("targets by round", () => {
  test("varying one exercise by round leaves the others as they were", () => {
    const draft = superset();
    const varied = vary(draft, 2, HEAVIER);
    expect(prescriptionOf(varied)).toEqual({ per: "by_round", rounds: [EIGHT, EIGHT, HEAVIER] });
    expect(memberOf(varied, 1)).toBe(memberOf(draft, 1));
  });

  test("rounds made the same again are one target for every round, as saved", () => {
    const draft = superset();
    const { id } = memberOf(draft);
    const again = sameAsFirst(id, roundId(id, 2))(vary(draft, 2, HEAVIER));
    expect(sameDraft(again, draft)).toBe(true);
  });

  test("rounds added repeat the last, and rounds taken away come off the end", () => {
    const series = seriesAt(vary(superset(), 2, HEAVIER));
    const roundsOf = (count: number) => {
      const [member] = resizeRounds(series, count).steps;
      return member?.kind === StepKind.Exercise ? member.prescription : null;
    };
    expect(roundsOf(5)).toEqual({
      per: "by_round",
      rounds: [EIGHT, EIGHT, HEAVIER, HEAVIER, HEAVIER],
    });
    expect(roundsOf(2)).toEqual({ per: "every_round", targets: EIGHT });
  });

  test("a value put back as it was leaves nothing to save", () => {
    const draft = superset();
    const { id } = memberOf(draft);
    const typed = (count: number) =>
      inStep(id, (step) =>
        changeTargets(step, null, ({ repetitions: _was, ...targets }) => ({
          ...targets,
          repetitions: reps(count),
        })),
      );
    expect(sameDraft(typed(8)(typed(9)(draft)), draft)).toBe(true);
  });

  test("a rule broken by a round names that round's field, or the first's for every round", () => {
    const tooMany = { repetitions: reps(100_000) };
    const every = draftWith(build.series(3, [build.member(SQUAT.id, tooMany)]));
    expect([...brokenRules(every).keys()]).toEqual([
      `${roundId(memberOf(every).id, 0)}.targets.repetitions`,
    ]);
    const varied = vary(superset(), 1, tooMany);
    expect([...brokenRules(varied).keys()]).toEqual([
      `${roundId(memberOf(varied).id, 1)}.targets.repetitions`,
    ]);
  });

  test("text a round can't use is to fix in its exercise, and goes with the round", () => {
    const draft = superset();
    const { id } = memberOf(draft);
    const field = `${roundId(id, 2)}.targets.repetitions`;
    const typed = keepText(draft, field, "eight");
    expect(toFix(typed)).toMatchObject([{ field, part: "repetitions", step: { id } }]);
    const series = seriesAt(typed);
    const fewer = edit(
      opened<string>(typed),
      inSeries(series.id, (was) => resizeRounds(was, 2)),
    );
    expect(toFix(fewer.draft)).toEqual([]);
  });
});

describe("a series", () => {
  test("starts empty with 3 rounds, and can be saved", () => {
    const id = nextId();
    const draft = addSeries(draftWith(), id);
    expect(seriesAt(draft)).toEqual({
      id,
      kind: "series",
      rounds: 3,
      steps: [],
      recovery: null,
      note: null,
    });
    expect(stepViolations(draft.steps)).toEqual([]);
  });

  test("takes exercises at its end, or after one that is in it", () => {
    const draft = superset();
    const series = seriesAt(draft);
    const [first] = series.steps;
    const last = addExercise(draft, RUN, { kind: "series", seriesId: series.id }, nextId);
    expect(seriesAt(last.draft).steps.map(({ id }) => id)).toEqual([
      ...series.steps.map(({ id }) => id),
      last.id,
    ]);
    const between = addExercise(draft, RUN, { kind: "after", stepId: first?.id ?? "" }, nextId);
    expect(seriesAt(between.draft).steps[1]).toMatchObject({
      id: between.id,
      prescription: { per: "every_round", targets: {} },
    });
    expect(between.draft.versions[between.id]).toBe(RUN.version);
  });

  test("its steps move, are copied and are removed within it", () => {
    const draft = superset();
    const [squat, plank] = [memberOf(draft, 0).id, memberOf(draft, 1).id];
    expect(canMoveStep(draft, squat, -1)).toBe(false);
    expect(canMoveStep(draft, plank, 1)).toBe(false);
    expect(memberOf(moveStep(draft, plank, -1)).id).toBe(plank);
    expect(seriesAt(removeStep(draft, squat)).steps.map(({ id }) => id)).toEqual([plank]);
    const copied = duplicateStep(draft, squat, nextId);
    expect(seriesAt(copied?.draft ?? draft).steps.map(({ id }) => id)).toEqual([
      squat,
      copied?.id,
      plank,
    ]);
  });

  test("its recovery loses its time and keeps its note", () => {
    const series = {
      ...seriesAt(superset()),
      recovery: { time: minutes(2), note: "Walk" },
    };
    expect(changeRoundRecovery(series, { time: null }).recovery).toEqual({
      time: null,
      note: "Walk",
    });
    expect(changeRoundRecovery({ ...series, recovery: null }, { time: null }).recovery).toBeNull();
  });
});

describe("moving into a series", () => {
  test("a new series has a round for each working set, with its targets", () => {
    const draft = draftWith(build.exercise(SQUAT.id, 4, EIGHT));
    const id = idAt(draft.steps, 0);
    const moved = moveIntoSeries(draft, id, { kind: "new", id: nextId() });
    expect(seriesAt(moved)).toMatchObject({
      rounds: 4,
      recovery: null,
      steps: [{ id, prescription: { per: "every_round", targets: EIGHT } }],
    });
  });

  test("sets that differ become targets by round, fitted to the series' rounds", () => {
    const draft = draftWith(
      build.series(2, [build.member(PLANK.id, { hold: seconds(30) })]),
      build.exercise(SQUAT.id, 3, EIGHT),
    );
    const id = idAt(draft.steps, 1);
    const varied = inStep(id, (step) =>
      changeTargets(step, step.sets[0]?.id ?? "", () => ({ ...HEAVIER })),
    )(draft);
    const moved = moveIntoSeries(varied, id, { kind: "existing", id: idAt(draft.steps, 0) });
    expect(moved.steps).toHaveLength(1);
    expect(prescriptionOf(moved, 1)).toEqual({ per: "by_round", rounds: [HEAVIER, EIGHT] });
  });

  test("text typed in a set stays with it as a round, and back out as a set", () => {
    const draft = draftWith(build.exercise(SQUAT.id, 3, EIGHT));
    const step = exerciseIn(draft, idAt(draft.steps, 0));
    const typed = keepText(draft, `${idAt(step.sets, 1)}.targets.load`, "heavy");
    const moved = moveIntoSeries(typed, step.id, { kind: "new", id: nextId() });
    expect(moved.unusable).toEqual({ [`${roundId(step.id, 1)}.targets.load`]: "heavy" });
    const out = moveOutOfSeries(moved, step.id, nextId);
    const { sets } = exerciseIn(out, step.id);
    expect(out.unusable).toEqual({ [`${idAt(sets, 1)}.targets.load`]: "heavy" });
  });

  test("a rest or an instruction goes into a series that is there, and never starts one", () => {
    const draft = draftWith(build.series(2, []), build.rest(seconds(30)), build.warmUp());
    const [series, rest, warmUp] = [0, 1, 2].map((index) => idAt(draft.steps, index));
    if (!series || !rest || !warmUp) throw new Error("Three steps");
    expect(moveIntoSeries(draft, rest, { kind: "new", id: nextId() })).toBe(draft);
    const moved = moveIntoSeries(draft, rest, { kind: "existing", id: series });
    expect(memberOf(moved).id).toBe(rest);
    expect(choicesFor(draft, warmUp)).toEqual([]);
    expect(choicesFor(draft, series)).toEqual([]);
  });

  test("a full series is not a choice", () => {
    const full = build.series(
      1,
      Array.from({ length: 30 }, () => build.rest(seconds(10))),
    );
    const draft = draftWith(full, build.exercise(SQUAT.id, 1, EIGHT));
    expect(choicesFor(draft, idAt(draft.steps, 1))).toEqual([]);
  });

  test("says how many warm-up sets, extra sets and set notes stay behind", () => {
    const draft = draftWith(build.exercise(SQUAT.id, 3, EIGHT));
    const step = exerciseIn(draft, idAt(draft.steps, 0));
    const [warmUp, noted, plain] = step.sets;
    if (!warmUp || !noted || !plain) throw new Error("Three sets");
    const sets = [{ ...warmUp, kind: "warm_up" as const }, { ...noted, note: "Belt" }, plain];
    const fresh = { kind: "new" as const, id: nextId() };
    expect(lostInSeries(draft, { ...step, sets }, fresh)).toEqual({
      warmUps: 1,
      sets: 0,
      notes: 1,
    });
    const walk = { time: null, note: "Walk" };
    expect(lostInSeries(draft, { ...step, recovery: walk }, fresh).notes).toBe(1);
    const own = step.sets.map((set) => ({ ...set, recovery: walk }));
    const bySet = { ...step, recoveryPer: "set" as const, sets: own };
    // There is no recovery after the last.
    expect(lostInSeries(draft, bySet, fresh).notes).toBe(2);
  });

  test("sets past the series' rounds are lost only where they say something of their own", () => {
    const draft = draftWith(build.series(3, []), build.exercise(SQUAT.id, 5, EIGHT));
    const to = { kind: "existing" as const, id: idAt(draft.steps, 0) };
    const id = idAt(draft.steps, 1);
    const lost = (from: RoutineDraft, into = to) =>
      lostInSeries(from, exerciseIn(from, id), into).sets;
    expect(lost(draft)).toBe(0);
    const last = idAt(exerciseIn(draft, id).sets, 4);
    expect(lost(keepText(draft, `${last}.targets.load`, "heavy"))).toBe(2);
    const varied = inStep(id, (step) => changeTargets(step, last, () => HEAVIER))(draft);
    expect(lost(varied)).toBe(2);
    const five = {
      ...varied,
      steps: varied.steps.map((s) => (s.id === to.id ? { ...s, rounds: 5 } : s)),
    };
    expect(lost(five)).toBe(0);
    expect(lostInSeries(varied, exerciseIn(varied, id), { kind: "new", id: nextId() }).sets).toBe(
      0,
    );
  });
});

describe("moving out of a series", () => {
  test("an exercise follows the series with a set for each round and its targets", () => {
    const draft = vary(superset(), 2, HEAVIER);
    const { id } = memberOf(draft);
    const out = moveOutOfSeries(draft, id, nextId);
    expect(out.steps.map((step) => step.kind)).toEqual(["series", "exercise"]);
    expect(exerciseIn(out, id).sets.map(({ targets }) => targets)).toEqual([EIGHT, EIGHT, HEAVIER]);
    expect(seriesAt(out).steps).toHaveLength(1);
    expect(routineStepsInput.safeParse(inputOf(out).steps).success).toBe(true);
  });

  test("a rest follows the series as it was", () => {
    const draft = draftWith(build.series(2, [build.rest(seconds(30))]));
    const rest = memberOf(draft);
    expect(moveOutOfSeries(draft, rest.id, nextId).steps[1]).toEqual(rest);
  });

  test("an exercise of more rounds than a step has sets keeps the first of them", () => {
    const draft = draftWith(build.series(60, [build.member(RUN.id, { distance: meters(400) })]));
    const { id } = memberOf(draft);
    expect(exerciseIn(moveOutOfSeries(draft, id, nextId), id).sets).toHaveLength(50);
    expect(lostOutOfSeries(draft, id)).toBe(0);
    expect(lostOutOfSeries(vary(draft, 59, { distance: meters(800) }), id)).toBe(10);
    const short = vary(superset(), 2, HEAVIER);
    expect(lostOutOfSeries(short, memberOf(short).id)).toBe(0);
  });
});

const added = (was: RoutineDraft, seriesId: string) =>
  addExercise(was, RUN, { kind: "series", seriesId }, nextId).draft;

describe("undoing in a series", () => {
  const undoneAs = { done: "Done", stepId: null };

  test("goes to the step that was removed, moved or changed in it", () => {
    const draft = superset();
    const [squat, plank] = [memberOf(draft, 0).id, memberOf(draft, 1).id];
    const undoOf = (change: (was: RoutineDraft) => RoutineDraft) =>
      stepToUndo(editUndoably(opened<string>(draft), change, undoneAs));
    expect(undoOf((was) => removeStep(was, plank))).toBe(plank);
    expect(undoOf((was) => vary(was, 1, { repetitions: reps(12) }))).toBe(squat);
  });

  test("goes beside a step it takes away, or to the series left empty", () => {
    const draft = superset();
    const inIt = editUndoably(
      opened<string>(draft),
      (was) => added(was, idAt(draft.steps, 0)),
      undoneAs,
    );
    expect(stepToUndo(inIt)).toBe(memberOf(draft, 1).id);
    const empty = draftWith(build.series(3, []));
    const id = idAt(empty.steps, 0);
    expect(stepToUndo(editUndoably(opened<string>(empty), (was) => added(was, id), undoneAs))).toBe(
      id,
    );
  });
});
