import type { RoutineMuscles } from "../../routine/routine-muscles.ts";
import { MUSCLE_GROUPS } from "../../vocabulary/muscle-groups.ts";

// Finding routines by the muscles they work (R-7): what to work, what to avoid, and which routines
// that keeps. It reads what a routine contains; it never says what to train.

/** What a muscle is chosen for. */
export type MuscleMode = "work" | "avoid";

/** Muscle group ids, each under one mode at most, head to foot. */
export type ChosenMuscles = Record<MuscleMode, readonly string[]>;

export const NO_MUSCLES: ChosenMuscles = { work: [], avoid: [] };

/** `ids` that are muscle groups, each once, head to foot. */
export const inBodyOrder = (ids: readonly string[]): string[] =>
  MUSCLE_GROUPS.flatMap(({ id }) => (ids.includes(id) ? [id] : []));

/** `chosen` with the muscle `id` chosen under `mode`, or no longer; the other mode lets go of it. */
export function withPicked(chosen: ChosenMuscles, mode: MuscleMode, id: string): ChosenMuscles {
  const without = (ids: readonly string[]) => ids.filter((one) => one !== id);
  const other = mode === "work" ? "avoid" : "work";
  const picked = chosen[mode].includes(id)
    ? without(chosen[mode])
    : inBodyOrder([...chosen[mode], id]);
  return { ...chosen, [mode]: picked, [other]: without(chosen[other]) };
}

/** Which of `ids` a routine works, by how. */
export const involvementIn = (muscles: RoutineMuscles, ids: readonly string[]) => ({
  primary: ids.filter((id) => muscles.primary.some((primary) => primary.id === id)),
  secondary: ids.filter((id) => muscles.secondary.includes(id)),
});

export enum MuscleVerdict {
  Kept = "kept",
  /** Hidden only because some of its exercises don't say which muscles they work. */
  Unknown = "unknown",
  Hidden = "hidden",
}

/** Whether `chosen` keeps a routine that works `muscles`. */
export function muscleVerdict(muscles: RoutineMuscles, chosen: ChosenMuscles): MuscleVerdict {
  const verdicts = [workVerdict(muscles, chosen.work), avoidVerdict(muscles, chosen.avoid)];
  if (verdicts.includes(MuscleVerdict.Hidden)) return MuscleVerdict.Hidden;
  return verdicts.includes(MuscleVerdict.Unknown) ? MuscleVerdict.Unknown : MuscleVerdict.Kept;
}

const ifKnown = ({ unspecified }: RoutineMuscles, verdict: MuscleVerdict) =>
  unspecified.length > 0 ? MuscleVerdict.Unknown : verdict;

function workVerdict(muscles: RoutineMuscles, work: readonly string[]): MuscleVerdict {
  if (work.length === 0) return MuscleVerdict.Kept;
  // A stretch isn't work.
  if (muscles.stretches) return MuscleVerdict.Hidden;
  const { primary, secondary } = involvementIn(muscles, work);
  return primary.length + secondary.length > 0
    ? MuscleVerdict.Kept
    : ifKnown(muscles, MuscleVerdict.Hidden);
}

function avoidVerdict(muscles: RoutineMuscles, avoid: readonly string[]): MuscleVerdict {
  if (avoid.length === 0 || muscles.stretches) return MuscleVerdict.Kept;
  return involvementIn(muscles, avoid).primary.length > 0
    ? MuscleVerdict.Hidden
    : ifKnown(muscles, MuscleVerdict.Kept);
}

/** The working sets with any of `ids` as a primary muscle, each counted once. */
export const setsFor = ({ primarySets }: RoutineMuscles, ids: readonly string[]): number =>
  primarySets
    .filter((together) => together.ids.some((id) => ids.includes(id)))
    .reduce((total, { sets }) => total + sets, 0);

/**
 * Routines that work any of `work`, those it is a primary muscle of first: most of its sets
 * first, and otherwise in the order given. An empty half is left out.
 */
export function byInvolvement<T extends { muscles: RoutineMuscles }>(
  routines: readonly T[],
  work: readonly string[],
) {
  const isPrimary = ({ muscles }: T) => involvementIn(muscles, work).primary.length > 0;
  return [
    {
      involvement: "primary" as const,
      items: routines
        .filter(isPrimary)
        .toSorted((a, b) => setsFor(b.muscles, work) - setsFor(a.muscles, work)),
    },
    { involvement: "secondary" as const, items: routines.filter((one) => !isPrimary(one)) },
  ].filter(({ items }) => items.length > 0);
}
