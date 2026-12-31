import { type TargetField, TargetKind } from "../../../routine/targets.ts";
import type { DraftExercise, DraftSet, DraftTargets } from "./draft-steps.ts";

// What a set aims at first: how many, how long, how far, or as many as it takes. The rest of its
// targets stand beside that one.

export const Aim = {
  Reps: "reps",
  /** A timed hold. */
  Time: "time",
  Distance: "distance",
  Duration: "duration",
  ToFailure: "to_failure",
} as const;
export type Aim = (typeof Aim)[keyof typeof Aim];

/** The target that says how much of each aim. */
export const FIELD_OF = {
  [Aim.Reps]: "repetitions",
  [Aim.Time]: "hold",
  [Aim.Distance]: "distance",
  [Aim.Duration]: "duration",
} as const satisfies Record<Exclude<Aim, "to_failure">, TargetField>;

/** The aims with a value, the one a new set starts with first. */
const MEASURED = [Aim.Reps, Aim.Time, Aim.Distance, Aim.Duration] as const;

const TO_FAILURE = { kind: TargetKind.ToFailure } as const;

const isToFailure = ({ repetitions, hold }: DraftTargets) =>
  repetitions?.kind === TargetKind.ToFailure || hold?.kind === TargetKind.ToFailure;

/** Whether `aim` is one that cardio goes by. */
export const isGoneBy = (aim: Aim | null): aim is "distance" | "duration" =>
  aim === Aim.Distance || aim === Aim.Duration;

/** The aims to choose from for an exercise that records `fields`. */
export const aimsFor = (fields: readonly string[]): Aim[] => {
  const measured = MEASURED.filter((aim) => fields.includes(FIELD_OF[aim]));
  return measured.every(isGoneBy) ? measured : [...measured, Aim.ToFailure];
};

/** Whether an exercise that records `fields` only ever goes by distance or duration. */
export const onlyGoesBy = (fields: readonly string[]): boolean => {
  const aims = aimsFor(fields);
  return aims.length > 0 && aims.every(isGoneBy);
};

/** Whether `step` is one effort by distance or duration, as cardio is until it is given more sets. */
export const isOneEffort = ({ sets, meaning }: DraftExercise): boolean =>
  sets.length === 1 && onlyGoesBy(meaning.performanceFields);

/** What `set` aims at: what its targets say, else what was `chosen`, else the first there is. */
export function aimOf(
  { targets }: Pick<DraftSet, "targets">,
  fields: readonly string[],
  chosen?: Aim,
): Aim | null {
  if (isToFailure(targets)) return Aim.ToFailure;
  const stated = MEASURED.find((aim) => targets[FIELD_OF[aim]] !== undefined);
  if (stated !== undefined) return stated;
  const aims = aimsFor(fields);
  // Failure is stated on the set itself, so it is never only chosen.
  return chosen !== undefined && chosen !== Aim.ToFailure && aims.includes(chosen)
    ? chosen
    : (aims[0] ?? null);
}

/**
 * `targets` aiming at `aim`: a value for another aim goes, a pace unless it still goes by
 * distance or duration, and reps in reserve with failure.
 */
export function withAim(targets: DraftTargets, aim: Aim, fields: readonly string[]): DraftTargets {
  const {
    repetitions,
    hold,
    distance: _distance,
    duration: _duration,
    pace,
    "reps-in-reserve": reserve,
    ...rest
  } = targets;
  if (aim === Aim.ToFailure) {
    const timed =
      repetitions === undefined && (hold !== undefined || !fields.includes("repetitions"));
    return timed ? { ...rest, hold: TO_FAILURE } : { ...rest, repetitions: TO_FAILURE };
  }
  const kept: DraftTargets = {
    ...rest,
    ...(reserve === undefined ? {} : { "reps-in-reserve": reserve }),
    ...(pace === undefined || !isGoneBy(aim) ? {} : { pace }),
  };
  const field = FIELD_OF[aim];
  const value = targets[field];
  return value === undefined || value.kind === TargetKind.ToFailure
    ? kept
    : { ...kept, [field]: value };
}

/** Whether aiming `targets` at `aim` drops a value: To failure, a choice, isn't one. */
export function losesValue(targets: DraftTargets, aim: Aim, fields: readonly string[]): boolean {
  const next = withAim(targets, aim, fields);
  const kept = new Set<unknown>(Object.values(next));
  return Object.values(targets).some(
    (value) => value.kind !== TargetKind.ToFailure && !kept.has(value),
  );
}

/** The targets a set's fields edit, in the order they stand after its aim. */
const BESIDE_AIM = ["load", "assistance", "setting", "reps-in-reserve"] as const;

/** The fields a set shows: its aim's, then those its exercise records beside it. */
export function fieldsFor(
  set: Pick<DraftSet, "targets">,
  recorded: readonly string[],
  chosen?: Aim,
): TargetField[] {
  const aim = aimOf(set, recorded, chosen);
  const aimed = aim === null || aim === Aim.ToFailure ? null : FIELD_OF[aim];
  // A set may ask for repetitions each held for a time, or over a distance: both stay in reach.
  const alsoStated = MEASURED.map((each) => FIELD_OF[each]).filter(
    (field) =>
      field !== aimed &&
      set.targets[field] !== undefined &&
      set.targets[field].kind !== TargetKind.ToFailure,
  );
  // A pace is recorded with a distance, whichever of the two the set goes by.
  const hasPace =
    set.targets.pace !== undefined || (isGoneBy(aim) && recorded.includes("distance"));
  return [
    ...(aimed === null ? [] : [aimed]),
    ...alsoStated,
    ...(hasPace ? (["pace"] as const) : []),
    ...BESIDE_AIM.filter(
      (field) =>
        recorded.includes(field) && !(field === "reps-in-reserve" && aim === Aim.ToFailure),
    ),
  ];
}
