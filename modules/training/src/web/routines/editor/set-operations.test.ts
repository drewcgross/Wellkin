import { describe, expect, test } from "vitest";
import { RecoveryPer, SetKind } from "../../../routine/routine-document.ts";
import { stepViolations } from "../../../routine/routine-rules.ts";
import { hasOwnSets } from "../../../routine/set-summary.ts";
import { kilograms, minutes, reps, seconds } from "../../../seed/routine-steps.ts";
import { build, idAt, nextId, SQUAT, storedStep } from "./draft.fixtures.ts";
import {
  addSet,
  canMoveSet,
  changeTargets,
  duplicateSet,
  makeWarmUp,
  moveSet,
  noteSet,
  removeSet,
  resize,
  changeRecoveryAfter,
  changeSharedRecovery,
  withTarget,
} from "./set-operations.ts";
import type { DraftExercise, DraftSet } from "./draft-steps.ts";

const FIVE = { repetitions: reps(5), load: kilograms(80) };

/** Two warm-up sets and two working ones, each with a recovery of its own but the last. */
const ramped = () =>
  storedStep(
    build.exerciseBySet(SQUAT.id, [
      build.set({ repetitions: reps(10) }, { warmUp: true, recovery: seconds(30) }),
      build.set({ repetitions: reps(8) }, { warmUp: true, recovery: seconds(60) }),
      build.set(FIVE, { recovery: minutes(2), note: "Pause at the bottom." }),
      build.set({ repetitions: reps(3) }),
    ]),
  );

const six = (targets: DraftSet["targets"]) => withTarget(targets, "repetitions", reps(6));

/** A step as its sets read: kind, repetitions and the seconds of recovery after each. */
const read = (step: DraftExercise) =>
  step.sets.map(({ kind, targets, recovery }) => {
    const count = targets.repetitions?.kind === "fixed" ? targets.repetitions.value.value : null;
    const rest = recovery?.time?.kind === "fixed" ? recovery.time.value.value / 1000 : null;
    return `${kind === SetKind.WarmUp ? "w" : ""}${count} ${rest}`;
  });

describe("sets of a step", () => {
  test("the built step reads as written", () => {
    expect(read(ramped())).toEqual(["w10 30", "w8 60", "5 120", "3 null"]);
  });

  test("more identical sets repeat the last; fewer drop from the end, and one always stays", () => {
    const step = storedStep(build.exercise(SQUAT.id, 3, FIVE, { recovery: minutes(2) }));
    const five = resize(step, 5, nextId);
    expect(five.sets.map(({ targets }) => targets)).toEqual([FIVE, FIVE, FIVE, FIVE, FIVE]);
    expect(five).toMatchObject({ recoveryPer: RecoveryPer.Step, recovery: { time: minutes(2) } });
    expect(hasOwnSets(five)).toBe(false);
    expect(resize(five, 2, nextId).sets).toEqual(step.sets.slice(0, 2));
    expect(resize(step, 0, nextId).sets).toHaveLength(1);
  });

  test("a warm-up set is added after the warm-ups, a working one at the end, like the one before", () => {
    expect(read(addSet(ramped(), SetKind.WarmUp, nextId))).toEqual([
      "w10 30",
      "w8 60",
      "w8 60",
      "5 120",
      "3 null",
    ]);
    expect(read(addSet(ramped(), SetKind.Working, nextId))).toEqual([
      "w10 30",
      "w8 60",
      "5 120",
      "3 120",
      "3 null",
    ]);
  });

  test("the first warm-up set goes before the working sets, with no values", () => {
    const step = storedStep(build.exercise(SQUAT.id, 2, FIVE, { recovery: minutes(2) }));
    const next = addSet(step, SetKind.WarmUp, nextId);
    expect(next.sets.map(({ kind, targets }) => [kind, targets])).toEqual([
      ["warm_up", {}],
      ["working", FIVE],
      ["working", FIVE],
    ]);
    expect(next.recovery?.time).toEqual(minutes(2));
  });

  test("a copied set follows its own, note and all", () => {
    const step = ramped();
    const next = duplicateSet(step, idAt(step.sets, 2), nextId);
    expect(read(next)).toEqual(["w10 30", "w8 60", "5 120", "5 120", "3 null"]);
    expect(next.sets.map(({ note }) => note)).toEqual([
      null,
      null,
      "Pause at the bottom.",
      "Pause at the bottom.",
      null,
    ]);
    expect(stepViolations([next])).toEqual([]);
  });

  test("a removed set takes its recovery, and the new last set has none", () => {
    const step = ramped();
    expect(read(removeSet(step, idAt(step.sets, 0)))).toEqual(["w8 60", "5 120", "3 null"]);
    expect(read(removeSet(step, idAt(step.sets, 3)))).toEqual(["w10 30", "w8 60", "5 null"]);
    const one = storedStep(build.exercise(SQUAT.id, 1));
    expect(removeSet(one, idAt(one.sets, 0))).toBe(one);
  });

  test("a set moves among its own kind, and the recoveries keep their places", () => {
    const step = ramped();
    expect(read(moveSet(step, idAt(step.sets, 3), -1))).toEqual([
      "w10 30",
      "w8 60",
      "3 120",
      "5 null",
    ]);
    expect(canMoveSet(step, idAt(step.sets, 2), -1)).toBe(false);
    expect(moveSet(step, idAt(step.sets, 2), -1)).toBe(step);
    expect(canMoveSet(step, idAt(step.sets, 1), 1)).toBe(false);
  });

  test("a working set becomes the last warm-up set", () => {
    const step = ramped();
    const next = makeWarmUp(step, idAt(step.sets, 3));
    expect(read(next)).toEqual(["w10 30", "w8 60", "w3 120", "5 null"]);
    expect(stepViolations([next])).toEqual([]);
  });

  test("a target is set on one set or on all, and taken off again", () => {
    const step = storedStep(build.exercise(SQUAT.id, 2, FIVE));
    const all = changeTargets(step, null, six);
    expect(read(all)).toEqual(["6 null", "6 null"]);
    expect(read(changeTargets(step, idAt(step.sets, 1), six))).toEqual(["5 null", "6 null"]);
    expect(
      changeTargets(step, null, (targets) => withTarget(targets, "load", null)).sets[0]?.targets,
    ).toEqual({ repetitions: reps(5) });
  });

  test("changing one recovery leaves the others as they were", () => {
    const step = storedStep(build.exercise(SQUAT.id, 4, FIVE, { recovery: minutes(2) }));
    const next = changeRecoveryAfter(step, idAt(step.sets, 1), { time: seconds(90) });
    expect(read(next)).toEqual(["5 120", "5 90", "5 120", "5 null"]);
    expect(stepViolations([next])).toEqual([]);
  });

  test("one recovery for all replaces any the sets had, and keeps its note", () => {
    const next = changeSharedRecovery(ramped(), { time: seconds(45) });
    expect(next.recovery).toEqual({ time: seconds(45), note: null });
    expect(stepViolations([next])).toEqual([]);
    const noted = { ...next, recovery: { time: seconds(45), note: "Walk it off." } };
    expect(changeSharedRecovery(noted, { time: null }).recovery).toEqual({
      time: null,
      note: "Walk it off.",
    });
    expect(changeSharedRecovery(next, { time: null }).recovery).toBeNull();
  });

  test("a set's note comes off when it is emptied", () => {
    const step = ramped();
    expect(noteSet(step, idAt(step.sets, 2), "").sets[2]?.note).toBeNull();
  });
});
