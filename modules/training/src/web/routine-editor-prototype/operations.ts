/* oxlint-disable -- PROTOTYPE (issue 295): throwaway, never merged. */
// PROTOTYPE (issue 295). The pure edits the editor makes to a draft. Each returns a new routine; the
// ones Undo covers (a step or exercise added, removed or moved) also say what they did.
import {
  type Exercise,
  type ExerciseStep,
  exerciseStep,
  instruction,
  member,
  newId,
  type Prescription,
  type Routine,
  type Series,
  type SeriesMember,
  series,
  type Step,
  supporting,
  type WorkSet,
  workSet,
} from "./model.ts";

/** Where the library adds an exercise. */
export type Destination =
  | { kind: "end" }
  | { kind: "series"; id: string }
  | { kind: "after"; id: string };

/** What an edit Undo covers did, for the save bar's message. */
export interface Undoable {
  routine: Routine;
  message: string;
}

const replaceStep = (
  routine: Routine,
  id: string,
  next: (step: Step) => Step | Step[],
): Routine => ({
  ...routine,
  steps: routine.steps.flatMap((step) => (step.id === id ? next(step) : [step])),
});

export function updateStep<S extends Step>(routine: Routine, id: string, change: (step: S) => S) {
  return replaceStep(routine, id, (step) => change(step as S));
}

export function updateMember(
  routine: Routine,
  seriesId: string,
  memberId: string,
  change: (m: SeriesMember) => SeriesMember,
): Routine {
  return updateStep<Series>(routine, seriesId, (s) => ({
    ...s,
    members: s.members.map((m) => (m.id === memberId ? change(m) : m)),
  }));
}

/** The number a step shows: exercise steps and series count, supporting steps don't. */
export function stepNumbers(routine: Routine): Map<string, number> {
  const numbers = new Map<string, number>();
  let n = 0;
  for (const step of routine.steps)
    if (step.kind === "exercise" || step.kind === "series") numbers.set(step.id, ++n);
  return numbers;
}

/** A series' name in messages and the library: "#1 - Superset". */
export const seriesName = (routine: Routine, s: Series) =>
  `#${stepNumbers(routine).get(s.id) ?? "?"} - ${seriesLabel(s)}`;

/**
 * Superset for two strength exercises, Intervals when every exercise is cardio, Series otherwise.
 * Nothing is stored: the label and its hint follow the series' shape.
 */
export function seriesLabel(s: Series): "Superset" | "Intervals" | "Series" {
  if (s.members.length > 0 && s.members.every((m) => m.exercise.cardio)) return "Intervals";
  if (s.members.length === 2) return "Superset";
  return "Series";
}

export const seriesHint = (s: Series) =>
  ({
    Superset: "Go straight from one to the other.",
    Intervals: "Alternate these each round.",
    Series: "Do these in order each round.",
  })[seriesLabel(s)];

const stepName = (step: Step) =>
  step.kind === "exercise"
    ? step.exercise.name
    : step.kind === "series"
      ? seriesLabel(step)
      : { warmUp: "Warm-up", cooldown: "Cooldown", rest: "Rest", instruction: "Instruction" }[
          step.kind
        ];

export type NewStepKind = "exercise" | "series" | "warmUp" | "cooldown" | "rest" | "instruction";

/** A step from Add a step. Exercise and Series open the library instead (see the page). */
export function addStep(
  routine: Routine,
  kind: Exclude<NewStepKind, "exercise">,
): { routine: Routine; id: string } {
  const step: Step =
    kind === "series" ? series([]) : kind === "instruction" ? instruction() : supporting(kind);
  return { routine: { ...routine, steps: [...routine.steps, step] }, id: step.id };
}

export function addExercise(
  routine: Routine,
  exercise: Exercise,
  to: Destination,
): Undoable & { id: string } {
  const message = `${exercise.name} added`;
  if (to.kind === "series") {
    const m = member(exercise);
    return {
      routine: updateStep<Series>(routine, to.id, (s) => ({ ...s, members: [...s.members, m] })),
      message,
      id: m.id,
    };
  }
  const step = exerciseStep(exercise);
  if (to.kind === "after")
    return { routine: replaceStep(routine, to.id, (s) => [s, step]), message, id: step.id };
  return { routine: { ...routine, steps: [...routine.steps, step] }, message, id: step.id };
}

export function removeStep(routine: Routine, id: string): Undoable {
  const step = routine.steps.find((s) => s.id === id);
  return {
    routine: { ...routine, steps: routine.steps.filter((s) => s.id !== id) },
    message: `${step ? stepName(step) : "Step"} removed`,
  };
}

const copyStep = (step: Step): Step => {
  const id = newId("c");
  if (step.kind === "series")
    return { ...step, id, members: step.members.map((m) => ({ ...m, id: newId("m") })) };
  if (step.kind === "exercise")
    return { ...step, id, sets: step.sets?.map((s) => ({ ...s, id: newId("w") })) ?? null };
  return { ...step, id };
};

export function duplicateStep(routine: Routine, id: string): Undoable {
  const step = routine.steps.find((s) => s.id === id);
  return {
    routine: replaceStep(routine, id, (s) => [s, copyStep(s)]),
    message: `${step ? stepName(step) : "Step"} duplicated`,
  };
}

export function moveStep(routine: Routine, id: string, by: -1 | 1): Undoable {
  const steps = [...routine.steps];
  const at = steps.findIndex((s) => s.id === id);
  const to = at + by;
  if (at < 0 || to < 0 || to >= steps.length) return { routine, message: "" };
  const [step] = steps.splice(at, 1);
  steps.splice(to, 0, step!);
  return {
    routine: { ...routine, steps },
    message: `${stepName(step!)} moved ${by < 0 ? "up" : "down"}`,
  };
}

/** The working sets' first prescription, which a member keeps when a step joins a series. */
function asMember(step: ExerciseStep): { member: SeriesMember; warmUps: number } {
  const working = step.sets?.filter((s) => !s.warmUp) ?? [];
  const warmUps = (step.sets?.length ?? 0) - working.length;
  const first = working[0];
  const shared: Prescription = first
    ? {
        target: first.target,
        reps: first.reps,
        time: first.time,
        load: first.load,
        rir: first.rir,
        distance: first.distance,
        duration: first.duration,
        pace: first.pace,
      }
    : step.shared;
  return { member: member(step.exercise, { shared, goBy: step.goBy, note: step.note }), warmUps };
}

/** Moves an exercise step into a series, or into a new one in its place. */
export function moveIntoSeries(
  routine: Routine,
  stepId: string,
  seriesId: string | "new",
): Undoable {
  const step = routine.steps.find(
    (s): s is ExerciseStep => s.id === stepId && s.kind === "exercise",
  );
  if (!step) return { routine, message: "" };
  const { member: m, warmUps } = asMember(step);
  let next: Routine;
  let name: string;
  if (seriesId === "new") {
    const target = series([m], {
      rounds: step.sets ? String(step.sets.length - warmUps) : step.setCount,
    });
    next = replaceStep(routine, stepId, () => target);
    name = seriesName(next, target);
  } else {
    // Named as the user knew it before the move.
    name = seriesName(routine, routine.steps.find((s): s is Series => s.id === seriesId)!);
    next = updateStep<Series>(routine, seriesId, (s) => ({ ...s, members: [...s.members, m] }));
    next = { ...next, steps: next.steps.filter((s) => s.id !== stepId) };
  }
  const lost = warmUps
    ? ` Its ${warmUps} warm-up ${warmUps === 1 ? "set was" : "sets were"} removed.`
    : "";
  return { routine: next, message: `${step.exercise.name} moved into ${name}.${lost}` };
}

/** Moves a series member out, to stand as an exercise step after the series. */
export function moveOutOfSeries(routine: Routine, seriesId: string, memberId: string): Undoable {
  const s = routine.steps.find((x): x is Series => x.id === seriesId && x.kind === "series");
  const m = s?.members.find((x) => x.id === memberId);
  if (!s || !m) return { routine, message: "" };
  const step = exerciseStep(m.exercise, {
    shared: m.shared,
    setCount: s.rounds,
    recovery: "",
    goBy: m.goBy,
    note: m.note,
  });
  return {
    routine: replaceStep(routine, seriesId, () => [
      { ...s, members: s.members.filter((x) => x.id !== memberId) },
      step,
    ]),
    message: `${m.exercise.name} moved out of ${seriesName(routine, s)}`,
  };
}

export function removeMember(routine: Routine, seriesId: string, memberId: string): Undoable {
  const s = routine.steps.find((x): x is Series => x.id === seriesId && x.kind === "series");
  const m = s?.members.find((x) => x.id === memberId);
  return {
    routine: updateStep<Series>(routine, seriesId, (x) => ({
      ...x,
      members: x.members.filter((y) => y.id !== memberId),
    })),
    message: `${m?.exercise.name ?? "Exercise"} removed`,
  };
}

export function moveMember(
  routine: Routine,
  seriesId: string,
  memberId: string,
  by: -1 | 1,
): Undoable {
  let name = "";
  const next = updateStep<Series>(routine, seriesId, (s) => {
    const members = [...s.members];
    const at = members.findIndex((m) => m.id === memberId);
    const to = at + by;
    if (at < 0 || to < 0 || to >= members.length) return s;
    const [m] = members.splice(at, 1);
    name = m!.exercise.name;
    members.splice(to, 0, m!);
    return { ...s, members };
  });
  return { routine: next, message: name ? `${name} moved ${by < 0 ? "up" : "down"}` : "" };
}

export function duplicateMember(routine: Routine, seriesId: string, memberId: string): Undoable {
  let name = "";
  const next = updateStep<Series>(routine, seriesId, (s) => ({
    ...s,
    members: s.members.flatMap((m) => {
      if (m.id !== memberId) return [m];
      name = m.exercise.name;
      return [m, { ...m, id: newId("m") }];
    }),
  }));
  return { routine: next, message: `${name} duplicated` };
}

/** Varies a member by round: one prescription per round, each a copy of the shared one. */
export const editRounds = (s: Series, m: SeriesMember): SeriesMember => ({
  ...m,
  byRound:
    m.byRound ??
    Array.from({ length: Math.max(1, Number(s.rounds) || 1) }, () => ({ ...m.shared })),
});

// ---------- sets

/** Opens the set table: one row per set, each a copy of the shared prescription and recovery. */
export function customizeSets(step: ExerciseStep): ExerciseStep {
  if (step.sets) return step;
  const count = Math.max(1, Number.parseInt(step.setCount, 10) || 1);
  const sets: WorkSet[] = Array.from({ length: count }, (_, i) =>
    workSet({ ...step.shared, recovery: i < count - 1 ? step.recovery : "" }),
  );
  return { ...step, sets };
}

const editSets = (step: ExerciseStep, change: (sets: WorkSet[]) => WorkSet[]): ExerciseStep => ({
  ...step,
  sets: change(customizeSets(step).sets!),
});

/** A working set like the last, at the end; the set before it gains its recovery. */
export const addSet = (step: ExerciseStep) =>
  editSets(step, (sets) => {
    const last = sets.findLast((s) => !s.warmUp) ?? sets.at(-1);
    const before = sets.at(-2)?.recovery ?? "";
    const done = sets.map((s, i) =>
      i === sets.length - 1 && !s.recovery ? { ...s, recovery: before } : s,
    );
    return [...done, workSet({ ...last, id: newId("w"), warmUp: false, recovery: "", note: null })];
  });

/** A warm-up set before the working sets. */
export const addWarmUpSet = (step: ExerciseStep) =>
  editSets(step, (sets) => {
    const at = sets.filter((s) => s.warmUp).length;
    const next = [...sets];
    next.splice(at, 0, workSet({ ...sets[0], id: newId("w"), warmUp: true, rir: "", note: null }));
    return next;
  });

export const removeSet = (step: ExerciseStep, id: string) =>
  editSets(step, (sets) => {
    const next = sets.filter((s) => s.id !== id);
    // The last set has no recovery after it.
    return next.map((s, i) => (i === next.length - 1 ? { ...s, recovery: "" } : s));
  });

export const duplicateSet = (step: ExerciseStep, id: string) =>
  editSets(step, (sets) =>
    sets.flatMap((s) => (s.id === id ? [s, { ...s, id: newId("w"), note: null }] : [s])),
  );

export const makeWarmUp = (step: ExerciseStep, id: string) =>
  editSets(step, (sets) => {
    const set = sets.find((s) => s.id === id);
    if (!set) return sets;
    const rest = sets.filter((s) => s.id !== id);
    const at = rest.filter((s) => s.warmUp).length;
    rest.splice(at, 0, { ...set, warmUp: true });
    return rest;
  });

export const updateSet = (step: ExerciseStep, id: string, change: Partial<WorkSet>) =>
  editSets(step, (sets) => sets.map((s) => (s.id === id ? { ...s, ...change } : s)));
