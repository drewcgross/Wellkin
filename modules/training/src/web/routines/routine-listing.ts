import { RoutineGroup } from "../../routine/routine-group.ts";
import { nameMatcher } from "../exercise-search.ts";
import type { RoutineShow } from "./routines-view.ts";

/** What finding and grouping read of a routine. */
export interface ListedRoutine {
  id: string;
  name: string;
  origin: "system" | "private";
  ready: boolean;
  group: RoutineGroup;
  retiredAt: string | null;
}

/** Not a retired routine, nor a Wellkin one that isn't ready, which nobody can finish. */
const isCurrent = ({ origin, ready, retiredAt }: ListedRoutine) =>
  retiredAt === null && (origin === "private" || ready);

/** The routines the list can show: the current ones, and any the user marked a favourite. */
export const listed = <T extends ListedRoutine>(
  routines: readonly T[],
  favourites: readonly string[],
): T[] => routines.filter((routine) => isCurrent(routine) || favourites.includes(routine.id));

/**
 * The routines `search` and All, Yours or Favourites keep, by name. A favourite that is no longer
 * current shows only among the favourites.
 */
export function findRoutines<T extends ListedRoutine>(
  routines: readonly T[],
  {
    search,
    show,
    favourites,
  }: { search: string; show: RoutineShow; favourites: readonly string[] },
): T[] {
  const matches = nameMatcher(search);
  return routines.filter(
    (routine) =>
      (show === "favourites"
        ? favourites.includes(routine.id)
        : isCurrent(routine) && (show === "all" || routine.origin === "private")) &&
      matches([routine.name]),
  );
}

/** Routines under their headings, in the catalogue's order; a heading with none is left out. */
export const byGroup = <T extends ListedRoutine>(routines: readonly T[]) =>
  Object.values(RoutineGroup)
    .map((group) => ({ group, items: routines.filter((routine) => routine.group === group) }))
    .filter(({ items }) => items.length > 0);
