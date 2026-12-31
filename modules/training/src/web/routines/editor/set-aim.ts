import { type TargetField, TargetKind } from "../../../routine/targets.ts";
import type { DraftSet, DraftTargets } from "./draft-steps.ts";

// What a set aims at first: how many, how long, or as many as it takes. The rest of its targets
// stand beside that one.

export const Aim = { Reps: "reps", Time: "time", ToFailure: "to_failure" } as const;
export type Aim = (typeof Aim)[keyof typeof Aim];

const FIELD_OF = { [Aim.Reps]: "repetitions", [Aim.Time]: "hold" } as const;

const TO_FAILURE = { kind: TargetKind.ToFailure } as const;

const isToFailure = ({ repetitions, hold }: DraftTargets) =>
  repetitions?.kind === TargetKind.ToFailure || hold?.kind === TargetKind.ToFailure;

/** The aims to choose from for an exercise that records `fields`; none for one of cardio's kind. */
export const aimsFor = (fields: readonly string[]): Aim[] => {
  const measured = ([Aim.Reps, Aim.Time] as const).filter((aim) => fields.includes(FIELD_OF[aim]));
  return measured.length === 0 ? [] : [...measured, Aim.ToFailure];
};

/** What `set` aims at: what its targets say, else what was `chosen`, else the first there is. */
export function aimOf(
  { targets }: Pick<DraftSet, "targets">,
  fields: readonly string[],
  chosen?: Aim,
): Aim | null {
  if (isToFailure(targets)) return Aim.ToFailure;
  if (targets.repetitions !== undefined) return Aim.Reps;
  if (targets.hold !== undefined) return Aim.Time;
  const aims = aimsFor(fields);
  // Failure is stated on the set itself, so it is never only chosen.
  return chosen !== undefined && chosen !== Aim.ToFailure && aims.includes(chosen)
    ? chosen
    : (aims[0] ?? null);
}

/** `targets` aiming at `aim`: a value for another aim goes, and reps in reserve with failure. */
export function withAim(targets: DraftTargets, aim: Aim, fields: readonly string[]): DraftTargets {
  const { repetitions, hold, "reps-in-reserve": reserve, ...rest } = targets;
  const kept = reserve === undefined ? rest : { ...rest, "reps-in-reserve": reserve };
  if (aim === Aim.ToFailure) {
    const timed =
      repetitions === undefined && (hold !== undefined || !fields.includes("repetitions"));
    return timed ? { ...rest, hold: TO_FAILURE } : { ...rest, repetitions: TO_FAILURE };
  }
  if (aim === Aim.Reps) {
    return repetitions === undefined || repetitions.kind === TargetKind.ToFailure
      ? kept
      : { ...kept, repetitions };
  }
  return hold === undefined || hold.kind === TargetKind.ToFailure ? kept : { ...kept, hold };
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
  const aimed: TargetField[] =
    aim === Aim.Reps ? ["repetitions"] : aim === Aim.Time ? ["hold"] : [];
  // A set may ask for repetitions each held for a time: both stay in reach.
  if (aim === Aim.Reps && set.targets.hold !== undefined) aimed.push("hold");
  return [
    ...aimed,
    ...BESIDE_AIM.filter(
      (field) =>
        recorded.includes(field) && !(field === "reps-in-reserve" && aim === Aim.ToFailure),
    ),
  ];
}

/** The targets a set states that its fields don't edit yet, shown as they read. */
export const READ_ONLY_FIELDS = ["duration", "distance", "pace"] as const satisfies TargetField[];
