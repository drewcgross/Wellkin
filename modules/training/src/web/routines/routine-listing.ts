import { LOCALE } from "@wellkin/core";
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

/** What the user has marked, and whether they asked for retired routines too. */
interface Asked {
  favourites: readonly string[];
  showRetired: boolean;
}

/** Not a Wellkin routine that isn't ready, which nobody can finish, nor a retired one unasked. */
const isCurrent = ({ origin, ready, retiredAt }: ListedRoutine, showRetired: boolean) =>
  (retiredAt === null || showRetired) && (origin === "private" || ready);

/** The routines the list can show: the current ones, and any the user marked a favourite. */
export const listed = <T extends ListedRoutine>(
  routines: readonly T[],
  { favourites, showRetired }: Asked,
): T[] =>
  routines.filter((routine) => isCurrent(routine, showRetired) || favourites.includes(routine.id));

/**
 * The routines `search` and All, Yours or Favourites keep, by name. A favourite that is no longer
 * current shows only among the favourites.
 */
export function findRoutines<T extends ListedRoutine>(
  routines: readonly T[],
  { search, show, favourites, showRetired }: Asked & { search: string; show: RoutineShow },
): T[] {
  const matches = nameMatcher(search);
  return routines.filter(
    (routine) =>
      (show === "favourites"
        ? favourites.includes(routine.id)
        : isCurrent(routine, showRetired) && (show === "all" || routine.origin === "private")) &&
      matches([routine.name]),
  );
}

const collator = new Intl.Collator(LOCALE);

/**
 * `results`, the ids listed when a routine was opened, with a `copy` of it where the list puts it:
 * by name, under the same heading. A copy of a routine that wasn't among them isn't either.
 */
export function withCopy(
  results: readonly string[],
  { source, copy }: { source: string; copy: { id: string; name: string } },
  routines: readonly { id: string; name: string }[],
): string[] {
  const opened = results.indexOf(source);
  // An earlier try can have made it, though its reply was lost: then it was listed already.
  if (opened === -1 || results.includes(copy.id)) return [...results];
  const nameOf = (id: string | undefined) => routines.find((routine) => routine.id === id)?.name;
  const from = nameOf(source) ?? "";
  // A name before the source's starts the next heading.
  const isBetween = (name: string | undefined) =>
    name !== undefined &&
    collator.compare(from, name) <= 0 &&
    collator.compare(name, copy.name) < 0;
  let place = opened + 1;
  while (isBetween(nameOf(results[place]))) place += 1;
  return results.toSpliced(place, 0, copy.id);
}

/** Routines under their headings, in the catalogue's order; a heading with none is left out. */
export const byGroup = <T extends ListedRoutine>(routines: readonly T[]) =>
  Object.values(RoutineGroup)
    .map((group) => ({ group, items: routines.filter((routine) => routine.group === group) }))
    .filter(({ items }) => items.length > 0);
