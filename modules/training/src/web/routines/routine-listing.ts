import { RoutineGroup } from "../../routine/routine-group.ts";
import { nameMatcher } from "../exercise-search.ts";
import type { RoutineShow } from "./routines-view.ts";

/** What finding and grouping read of a routine. */
export interface ListedRoutine {
  name: string;
  origin: "system" | "private";
  ready: boolean;
  group: RoutineGroup;
}

/** The routines the list can show: not a Wellkin one that isn't ready, which nobody can finish. */
export const listed = <T extends ListedRoutine>(routines: readonly T[]): T[] =>
  routines.filter(({ origin, ready }) => origin === "private" || ready);

/** The routines `search` and All or Yours keep, by name. */
export function findRoutines<T extends ListedRoutine>(
  routines: readonly T[],
  { search, show }: { search: string; show: RoutineShow },
): T[] {
  const matches = nameMatcher(search);
  return routines.filter(
    ({ name, origin }) => (show === "all" || origin === "private") && matches([name]),
  );
}

/** Routines under their headings, in the catalogue's order; a heading with none is left out. */
export const byGroup = <T extends ListedRoutine>(routines: readonly T[]) =>
  Object.values(RoutineGroup)
    .map((group) => ({ group, items: routines.filter((routine) => routine.group === group) }))
    .filter(({ items }) => items.length > 0);
