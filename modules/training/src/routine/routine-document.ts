import { userText } from "@wellkin/core";
import { z } from "zod";
import { DistanceScale, Laterality, LoadBasis } from "../vocabulary/exercise-terms.ts";
import { storedTargets, targetsInput, timeTarget } from "./targets.ts";

// A routine's steps, stored as one document (ADR 0017): the shape as it is stored and read, and
// as it is sent. Shared by server and web. The two are built from one description, so they can't
// drift: what is sent leaves out each exercise step's adopted meaning, which the server fills in
// (ADR 0015). A change to the stored shape is additive, with a default here for what older
// documents and history snapshots lack, or migrates both.

/** How many private routines one user may have, retired ones included. */
export const MAX_PRIVATE_ROUTINES = 1000;

export const ROUTINE_NAME_MAX = 100;
export const ROUTINE_DESCRIPTION_MAX = 2000;
/** The routine's own note, and an instruction step's text. */
export const LONG_NOTE_MAX = 2000;
/** A note on a step, a set or a recovery. */
export const NOTE_MAX = 500;

/** Steps of a routine, not counting those inside a series. */
export const STEPS_MAX = 100;
/** Steps of one series. */
export const SERIES_STEPS_MAX = 30;
/** Sets of one exercise step. */
export const SETS_MAX = 50;
/** Rounds of one series. */
export const ROUNDS_MAX = 100;
/** Sets, and rounds with targets of their own, in the whole routine: keeps a save within the body limit. */
export const PRESCRIPTIONS_MAX = 500;

export const RoutineLevel = {
  Beginner: "beginner",
  Intermediate: "intermediate",
  Advanced: "advanced",
} as const;
export type RoutineLevel = (typeof RoutineLevel)[keyof typeof RoutineLevel];

/** Step kinds (glossary: Step). Each value is stored as written here, so it never changes. */
export const StepKind = {
  Exercise: "exercise",
  WarmUp: "warm_up",
  Cooldown: "cooldown",
  Rest: "rest",
  Instruction: "instruction",
  Series: "series",
} as const;
export type StepKind = (typeof StepKind)[keyof typeof StepKind];

export const SetKind = { WarmUp: "warm_up", Working: "working" } as const;
export type SetKind = (typeof SetKind)[keyof typeof SetKind];

/** Whether an exercise step states its recovery once, or on each set. */
export const RecoveryPer = { Step: "step", Set: "set" } as const;
export type RecoveryPer = (typeof RecoveryPer)[keyof typeof RecoveryPer];

/** Whether an exercise in a series aims at the same in every round, or states each round's. */
export const TargetsPer = { EveryRound: "every_round", ByRound: "by_round" } as const;
export type TargetsPer = (typeof TargetsPer)[keyof typeof TargetsPer];

/**
 * An exercise's adopted meaning (ADR 0015): the four attributes that change what a target means,
 * as they were when the author chose it.
 */
export const adoptedMeaning = z.strictObject({
  performanceFields: z.array(z.string()),
  laterality: z.enum(Laterality),
  loadBasis: z.enum(LoadBasis).nullable(),
  distanceScale: z.enum(DistanceScale).nullable(),
});
export type AdoptedMeaning = z.infer<typeof adoptedMeaning>;

const id = z.uuid().meta({
  description: "Stable: kept when the step or set is edited or moved. Unique in the routine.",
});

const sentNote = (max: number) =>
  userText({ max, multiLine: true })
    .nullable()
    .optional()
    .transform((note) => note ?? null)
    .meta({ description: `Up to ${max} characters.` });

/** The parts that differ between the stored and the sent document. */
const stored = {
  note: () => z.string().nullable(),
  targets: storedTargets,
  exercise: { exerciseId: z.uuid(), meaning: adoptedMeaning },
};
const sent = {
  note: sentNote,
  targets: targetsInput,
  exercise: {
    exerciseId: z.uuid(),
    exerciseVersion: z.number().int().positive().optional().meta({
      description:
        "The exercise's `version` as last read. Required on a new step or one whose exercise changes: the step adopts the exercise's current meaning, and a stale version fails with conflict. On a step already saved, sending it adopts the current meaning; leaving it out keeps the meaning the step has.",
    }),
    copiedFrom: z.uuid().optional().meta({
      description:
        "On a new step copied from one in the routine as last saved: that step's id. Without exerciseVersion the copy takes the meaning saved there, and its exercise may be retired or removed, as that step's may. Ignored when no saved step has that id and exercise.",
    }),
  },
};

function documentOf<
  Note extends z.ZodType,
  TargetsOf extends z.ZodType,
  Exercise extends z.core.$ZodShape,
>(parts: { note: (max: number) => Note; targets: TargetsOf; exercise: Exercise }) {
  const note = parts.note(NOTE_MAX);
  const recovery = z
    .strictObject({ time: timeTarget.nullable(), note })
    .nullable()
    .meta({ description: "The break after it, never after the last. Null: none stated." });
  const rest = z.strictObject({
    id,
    kind: z.literal(StepKind.Rest),
    time: timeTarget.nullable(),
    note,
  });
  const instruction = z.strictObject({
    id,
    kind: z.literal(StepKind.Instruction),
    text: parts
      .note(LONG_NOTE_MAX)
      .meta({ description: "Null while not written, which leaves the routine not ready." }),
  });
  const exercise = z.strictObject({
    id,
    kind: z.literal(StepKind.Exercise),
    ...parts.exercise,
    sets: z
      .array(z.strictObject({ id, kind: z.enum(SetKind), targets: parts.targets, recovery, note }))
      .min(1)
      .max(SETS_MAX),
    recoveryPer: z.enum(RecoveryPer).meta({
      description:
        "step: `recovery` holds between all its sets. set: each set but the last states its own.",
    }),
    recovery,
    note,
  });
  const seriesExercise = z.strictObject({
    id,
    kind: z.literal(StepKind.Exercise),
    ...parts.exercise,
    prescription: z
      .discriminatedUnion("per", [
        z.strictObject({ per: z.literal(TargetsPer.EveryRound), targets: parts.targets }),
        z.strictObject({
          per: z.literal(TargetsPer.ByRound),
          rounds: z.array(parts.targets).min(1).max(ROUNDS_MAX),
        }),
      ])
      .meta({ description: "One set per round: the same in every round, or one entry per round." }),
    note,
  });
  const series = z.strictObject({
    id,
    kind: z.literal(StepKind.Series),
    rounds: z.number(),
    steps: z
      .array(z.discriminatedUnion("kind", [seriesExercise, rest, instruction]))
      .max(SERIES_STEPS_MAX)
      .meta({ description: "Done in order each round: exercises, rests and instructions only." }),
    recovery,
    note,
  });
  return z
    .array(
      z.discriminatedUnion("kind", [
        exercise,
        z.strictObject({
          id,
          kind: z.literal(StepKind.WarmUp),
          time: timeTarget.nullable(),
          note,
        }),
        z.strictObject({
          id,
          kind: z.literal(StepKind.Cooldown),
          time: timeTarget.nullable(),
          note,
        }),
        rest,
        instruction,
        series,
      ]),
    )
    .max(STEPS_MAX);
}

/** The steps as they are stored and read. */
export const routineSteps = documentOf(stored);
export type RoutineStep = z.infer<typeof routineSteps>[number];

/** The steps as a save sends them. */
export const routineStepsInput = documentOf(sent);
export type SentRoutineStep = z.output<typeof routineStepsInput>[number];

type OfKind<Kind extends StepKind> = Extract<RoutineStep, { kind: Kind }>;
export type ExerciseStep = OfKind<typeof StepKind.Exercise>;
export type SeriesStep = OfKind<typeof StepKind.Series>;
export type InstructionStep = OfKind<typeof StepKind.Instruction>;
/** A warm-up, cooldown or rest: a length of time and a note. */
export type TimedStep = OfKind<
  typeof StepKind.WarmUp | typeof StepKind.Cooldown | typeof StepKind.Rest
>;
export type ExerciseSet = ExerciseStep["sets"][number];
/** What a series holds: an exercise with one set per round, a rest or an instruction. */
export type SeriesMember = SeriesStep["steps"][number];
export type SeriesExercise = Extract<SeriesMember, { kind: typeof StepKind.Exercise }>;
export type Recovery = NonNullable<ExerciseStep["recovery"]>;

type SentExercise =
  | Extract<SentRoutineStep, { kind: typeof StepKind.Exercise }>
  | Extract<
      Extract<SentRoutineStep, { kind: typeof StepKind.Series }>["steps"][number],
      { kind: typeof StepKind.Exercise }
    >;

type ExerciseIn<Step> =
  | Extract<Step, { kind: typeof StepKind.Exercise }>
  | (Step extends { kind: typeof StepKind.Series; steps: readonly (infer Member)[] }
      ? Extract<Member, { kind: typeof StepKind.Exercise }>
      : never);

/** `Step` with every exercise in it, or in its series, without `Left` and with `Added`. */
type WithExercises<Step, Left extends string, Added> = Step extends {
  kind: typeof StepKind.Exercise;
}
  ? Omit<Step, Left> & Added
  : Step extends { kind: typeof StepKind.Series; steps: readonly (infer Member)[] }
    ? Omit<Step, "steps"> & { steps: WithExercises<Member, Left, Added>[] }
    : Step;

/**
 * `steps` with `change` made to every exercise step, those in a series included: each comes back
 * without what it leaves out, `Left`, and with what it adds.
 */
export function mapExercises<Step, Left extends string = never, Added = unknown>(
  steps: readonly Step[],
  change: <Exercise extends ExerciseIn<Step>>(step: Exercise) => Omit<Exercise, Left> & Added,
): WithExercises<Step, Left, Added>[];
export function mapExercises(steps: readonly object[], change: (step: object) => object): object[] {
  const changed = (step: object): object => {
    if (!("kind" in step)) return step;
    if (step.kind === StepKind.Exercise) return change(step);
    return "steps" in step && Array.isArray(step.steps)
      ? { ...step, steps: step.steps.map(changed) }
      : step;
  };
  return steps.map(changed);
}

/** Every exercise step of `steps`, those in a series included, in order. */
export function exercisesIn(steps: readonly RoutineStep[]): (ExerciseStep | SeriesExercise)[];
export function exercisesIn(steps: readonly SentRoutineStep[]): SentExercise[];
export function exercisesIn(
  steps: readonly (RoutineStep | SentRoutineStep)[],
): (ExerciseStep | SeriesExercise | SentExercise)[] {
  const found: (ExerciseStep | SeriesExercise | SentExercise)[] = [];
  for (const step of steps) {
    if (step.kind === StepKind.Exercise) found.push(step);
    if (step.kind !== StepKind.Series) continue;
    for (const member of step.steps) if (member.kind === StepKind.Exercise) found.push(member);
  }
  return found;
}
