/* oxlint-disable -- PROTOTYPE (issue 295): throwaway, never merged. */
// PROTOTYPE (issue 295 routine editor, built from the approved canvas). Throwaway: never merged.
// The draft the editor edits. Every value is kept as the user typed it, the way the form holds it;
// readiness and estimates parse it. Persistence is stubbed: a routine lives in memory.

/** The targets an exercise's prescription can carry, from its recording fields. */
export type Field = "reps" | "time" | "load" | "rir" | "distance" | "duration" | "pace";

/** What a set of a strength or hold exercise aims at first. */
export type SetTarget = "reps" | "time" | "failure";

/** The distance the pace is per: per km (or mile), per 500 m for rowing, per 100 m for swimming. */
export type PaceBasis = "km" | "500m" | "100m";

export type Level = "" | "beginner" | "intermediate" | "advanced";

export interface Exercise {
  id: string;
  name: string;
  category: "strength" | "cardio" | "mobility" | "balance" | "sport";
  /** The targets it offers, in the order a set shows them. */
  fields: readonly Field[];
  /** Done on each side in turn: shown as a tag, never typed as a note. */
  eachSide?: boolean;
  paceBasis?: PaceBasis;
  /** A cardio activity that goes by distance or duration (never both). */
  cardio?: boolean;
  /** Track distances stay in meters, even with the imperial setting. */
  trackDistance?: boolean;
  /** How it changed since it was adopted, when it did. */
  status?: { kind: "retired" } | { kind: "updated"; change: string } | undefined;
}

/** One prescription: every value as typed; "" is not set. */
export interface Prescription {
  target: SetTarget;
  reps: string;
  time: string;
  load: string;
  rir: string;
  distance: string;
  duration: string;
  pace: string;
}

export interface WorkSet extends Prescription {
  id: string;
  warmUp: boolean;
  /** Recovery after this set; the last set has none. */
  recovery: string;
  note: string | null;
}

export type GoBy = "distance" | "duration";

export interface ExerciseStep {
  kind: "exercise";
  id: string;
  exercise: Exercise;
  /** How many identical sets, while the sets aren't customized. */
  setCount: string;
  /** The prescription every set shares, while they aren't customized. */
  shared: Prescription;
  /** Recovery between the identical sets. */
  recovery: string;
  /** The sets one by one, once customized; null while they share one prescription. */
  sets: WorkSet[] | null;
  goBy: GoBy;
  note: string | null;
}

export interface SeriesMember {
  id: string;
  exercise: Exercise;
  shared: Prescription;
  /** Different targets by round, once the author varies them; null while every round repeats. */
  byRound: Prescription[] | null;
  goBy: GoBy;
  note: string | null;
}

export interface Series {
  kind: "series";
  id: string;
  rounds: string;
  /** Recovery between rounds; null until added. */
  recovery: string | null;
  members: SeriesMember[];
  note: string | null;
}

export interface SupportingStep {
  kind: "warmUp" | "cooldown" | "rest";
  id: string;
  duration: string;
  note: string | null;
}

export interface Instruction {
  kind: "instruction";
  id: string;
  text: string;
}

export type Step = ExerciseStep | Series | SupportingStep | Instruction;

export interface Routine {
  id: string;
  name: string;
  level: Level;
  description: string | null;
  note: string | null;
  steps: Step[];
}

let counter = 0;
export const newId = (prefix = "n") => `${prefix}${++counter}`;

export const blankPrescription = (target: SetTarget = "reps"): Prescription => ({
  target,
  reps: "",
  time: "",
  load: "",
  rir: "",
  distance: "",
  duration: "",
  pace: "",
});

/** What a new set aims at first: the exercise's first set target. */
export const firstTarget = (exercise: Exercise): SetTarget =>
  exercise.fields.includes("reps") ? "reps" : exercise.fields.includes("time") ? "time" : "reps";

export const exerciseStep = (
  exercise: Exercise,
  init: Partial<ExerciseStep> = {},
): ExerciseStep => ({
  kind: "exercise",
  id: newId("s"),
  exercise,
  setCount: exercise.cardio ? "" : "3",
  shared: blankPrescription(firstTarget(exercise)),
  recovery: "",
  sets: null,
  goBy: "distance",
  note: null,
  ...init,
});

export const member = (exercise: Exercise, init: Partial<SeriesMember> = {}): SeriesMember => ({
  id: newId("m"),
  exercise,
  shared: blankPrescription(firstTarget(exercise)),
  byRound: null,
  goBy: "distance",
  note: null,
  ...init,
});

export const series = (members: SeriesMember[], init: Partial<Series> = {}): Series => ({
  kind: "series",
  id: newId("g"),
  rounds: "3",
  recovery: null,
  members,
  note: null,
  ...init,
});

export const supporting = (
  kind: SupportingStep["kind"],
  duration = "",
  note: string | null = null,
): SupportingStep => ({ kind, id: newId("p"), duration, note });

export const instruction = (text = ""): Instruction => ({
  kind: "instruction",
  id: newId("i"),
  text,
});

export const workSet = (init: Partial<WorkSet> = {}): WorkSet => ({
  ...blankPrescription(),
  id: newId("w"),
  warmUp: false,
  recovery: "",
  note: null,
  ...init,
});

export const blankRoutine = (): Routine => ({
  id: newId("r"),
  name: "",
  level: "",
  description: null,
  note: null,
  steps: [],
});

/** The exercises a step or series stands for, in order. */
export const exercisesOf = (step: Step): Exercise[] =>
  step.kind === "exercise"
    ? [step.exercise]
    : step.kind === "series"
      ? step.members.map((m) => m.exercise)
      : [];
