import { muscleGroupOf } from "../vocabulary/muscle-groups.ts";
import { compareNames } from "../by-name.ts";
import type { RoutineMuscles } from "./routine-muscles.ts";
import { type RoutineTime, shownTime } from "./time-estimate.ts";

// What a group of routines (glossary) says of the routines in it, worked out from each one's own
// facts: users read it on the group, and administrators while they plan one.

const MINUTE_MS = 60_000;

/**
 * As many of `items` as there is room for, `most`, and how many that leaves out. When it would be
 * only one, it shows instead: "+1 more" takes the room it needs.
 */
export function shownFew<T>(items: readonly T[], most: number): { shown: T[]; more: number } {
  const shown = items.length > most + 1 ? items.slice(0, most) : [...items];
  return { shown, more: items.length - shown.length };
}

/** How long each routine takes, shortest to longest as shown; null when any has no time. */
export function groupTime(times: readonly (RoutineTime | null)[]): RoutineTime | null {
  const known = times.filter((time) => time !== null);
  if (known.length < times.length || known.length === 0) return null;
  // As each routine's own row shows it, so the two never disagree by a rounding.
  const shown = known.map(shownTime);
  return {
    low: { value: Math.min(...shown.map(({ low }) => low)) * MINUTE_MS, unit: "ms" },
    high: { value: Math.max(...shown.map(({ high }) => high)) * MINUTE_MS, unit: "ms" },
    estimated: shown.some(({ about }) => about),
  };
}

const nameOf = (id: string) => muscleGroupOf(id)?.name ?? id;

export type GroupMuscles = Pick<RoutineMuscles, "stretches" | "primary" | "secondary">;

/**
 * The muscles a group's routines work: the working sets for each as primary, most first and then
 * by name, and those only ever secondary. One only warmed up has none, but is worked all the same.
 * A routine that only stretches does no sets that count, so it adds nothing unless every one does.
 */
export function groupMuscles(routines: readonly RoutineMuscles[]): GroupMuscles {
  const working = routines.filter(({ stretches }) => !stretches);
  const stretches = working.length === 0;
  const counted = stretches ? routines : working;
  const sets = new Map<string, number>();
  for (const { primary } of counted) {
    for (const { id, sets: more } of primary) {
      sets.set(id, (sets.get(id) ?? 0) + more);
    }
  }
  return {
    stretches,
    primary: [...sets]
      .map(([id, total]) => ({ id, sets: total }))
      .toSorted((a, b) => b.sets - a.sets || compareNames(nameOf(a.id), nameOf(b.id))),
    secondary: [...new Set(counted.flatMap(({ secondary }) => secondary))].filter(
      (id) => !sets.has(id),
    ),
  };
}

/** How much a routine says about the muscles it works. */
export const MuscleInformation = { All: "all", Some: "some", None: "none" } as const;
export type MuscleInformation = (typeof MuscleInformation)[keyof typeof MuscleInformation];

export const musclesKnown = ({
  primary,
  secondary,
  unspecified,
}: Pick<RoutineMuscles, "primary" | "secondary" | "unspecified">): MuscleInformation =>
  primary.length + secondary.length === 0
    ? MuscleInformation.None
    : unspecified.length > 0
      ? MuscleInformation.Some
      : MuscleInformation.All;
