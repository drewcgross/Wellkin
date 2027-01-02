import { groupMuscles } from "./group-facts.ts";
import type { RoutineMuscles } from "./routine-muscles.ts";

// How much work a group's routines prescribe for each muscle, for administrators planning one. It
// describes one performance of each routine: never a week's volume, never a recommendation (R-7).

export interface CoveredRoutine {
  name: string;
  ready: boolean;
  retiredAt: string | null;
  muscles: RoutineMuscles;
}

export interface GroupCoverage extends Pick<RoutineMuscles, "primary" | "secondary"> {
  /** How many routines it counts: those ready to use and not retired. */
  counted: number;
  /** The names of the others, in the group's order. */
  leftOut: string[];
  /** The exercises some counted routine has no working sets of, each once. */
  uncounted: string[];
  /** The exercises that don't say which muscles they work, each once. */
  unspecified: string[];
}

const once = (ids: readonly string[]) => [...new Set(ids)];

/**
 * The working sets of each routine once, by primary muscle: most first, then by name. A muscle
 * only warmed up has none to count, so it is secondary where another routine has it so, and otherwise left out:
 * what warms it up is among `uncounted`.
 */
export function groupCoverage(routines: readonly CoveredRoutine[]): GroupCoverage {
  const isCounted = ({ ready, retiredAt }: CoveredRoutine) => ready && retiredAt === null;
  const counted = routines.filter(isCounted).map(({ muscles }) => muscles);
  const { stretches, primary, secondary } = groupMuscles(
    counted.map((muscles) => ({
      ...muscles,
      primary: muscles.primary.filter(({ sets }) => sets > 0),
    })),
  );
  return {
    counted: counted.length,
    leftOut: routines.filter((routine) => !isCounted(routine)).map(({ name }) => name),
    // A stretch isn't a set worked, so routines that only stretch leave nothing to shade.
    primary: stretches ? [] : primary,
    secondary: stretches ? [] : secondary,
    uncounted: once(counted.flatMap(({ uncounted }) => uncounted)),
    unspecified: once(counted.flatMap(({ unspecified }) => unspecified)),
  };
}
