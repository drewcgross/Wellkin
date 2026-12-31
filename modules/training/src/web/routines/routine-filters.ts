import { LOCALE } from "@wellkin/core";
import type { AvailableEquipment } from "../../equipment-fit.ts";
import {
  EquipmentStatus,
  equipmentStatusOf,
  type RoutineNeed,
} from "../../routine/routine-equipment.ts";
import { type RoutineTime, shownTime } from "../../routine/time-estimate.ts";

// What narrows the routine list besides its search. A new filter is a field of `RoutineFilters`:
// a facet joins `FACETS` and `VALUES`; one of another kind is read, written, matched and counted
// beside `fits`. What it hides only because a routine doesn't say enough joins `Hidden`.

interface Item {
  id: string;
  name: string;
}

/** What the filters read of a routine. */
export interface FilterableRoutine {
  level: "beginner" | "intermediate" | "advanced" | null;
  time: RoutineTime | null;
  activityCategories: readonly Item[];
  equipment: {
    needs: readonly Pick<RoutineNeed, "alternatives">[];
    unspecified: readonly string[];
  };
}

/** Up to 30 minutes, 30 to 60, over 60, and no estimate. */
export const TIMES = ["short", "medium", "long", "none"] as const;
export const LEVELS = ["beginner", "intermediate", "advanced", "unspecified"] as const;
export type TimeChoice = (typeof TIMES)[number];
export type LevelChoice = (typeof LEVELS)[number];

/** A routine passes a facet holding any one of its values, and every filter that is on. */
export interface RoutineFilters {
  /** Fits my equipment. */
  fits: boolean;
  time: readonly TimeChoice[];
  level: readonly LevelChoice[];
  /** Activity category ids. */
  activity: readonly string[];
}
/** A filter that offers several values. */
export type RoutineFacet = Exclude<keyof RoutineFilters, "fits">;

export const NO_FILTERS: RoutineFilters = { fits: false, time: [], level: [], activity: [] };

/** Every facet, in the order the filters, the chips and the address list them. */
export const FACETS = ["time", "level", "activity"] as const satisfies readonly RoutineFacet[];

function timesOf({ time }: FilterableRoutine): TimeChoice[] {
  if (time === null) return ["none"];
  // As shown, so a routine is found under the time its row says.
  const { low, high } = shownTime(time);
  return [
    ...(low <= 30 ? (["short"] as const) : []),
    ...(high > 30 && low <= 60 ? (["medium"] as const) : []),
    ...(high > 60 ? (["long"] as const) : []),
  ];
}

/** Each facet's values a routine has. */
const VALUES: Record<RoutineFacet, (routine: FilterableRoutine) => readonly string[]> = {
  time: timesOf,
  level: ({ level }) => [level ?? "unspecified"],
  activity: ({ activityCategories }) => activityCategories.map(({ id }) => id),
};

/** How many routines are hidden only because they don't say enough, by what they don't say. */
export interface Hidden {
  equipment: number;
}

/** The routines `filters` keep, in their order, and how many more might fit but don't say. */
export function filterRoutines<T extends FilterableRoutine>(
  routines: readonly T[],
  filters: RoutineFilters,
  available: AvailableEquipment | undefined,
): { shown: T[]; hidden: Hidden } {
  const found = routines.filter((routine) =>
    FACETS.every((facet) => {
      const chosen: readonly string[] = filters[facet];
      return chosen.length === 0 || VALUES[facet](routine).some((value) => chosen.includes(value));
    }),
  );
  if (!filters.fits || available === undefined || available.kind === "notSetUp") {
    return { shown: found, hidden: { equipment: 0 } };
  }
  // A routine without exercises needs nothing, so it is kept, though its row claims no status.
  const statusOf = ({ equipment }: T) => equipmentStatusOf(equipment, available);
  return {
    shown: found.filter((routine) => {
      const status = statusOf(routine);
      return status === EquipmentStatus.Fits || status === EquipmentStatus.NoEquipment;
    }),
    hidden: {
      equipment: found.filter((routine) => statusOf(routine) === EquipmentStatus.NotFullySpecified)
        .length,
    },
  };
}

/** How many filters are on: a facet counts once, however many of its values are chosen. */
export const filtersOn = (filters: RoutineFilters): number =>
  (filters.fits ? 1 : 0) + FACETS.filter((facet) => filters[facet].length > 0).length;

/** `filters` with `value` of `facet` chosen, or no longer. */
export function withToggled(
  filters: RoutineFilters,
  facet: RoutineFacet,
  value: string,
): RoutineFilters {
  const chosen: readonly string[] = filters[facet];
  const values = chosen.includes(value)
    ? chosen.filter((one) => one !== value)
    : [...chosen, value];
  return { ...filters, [facet]: values };
}

const collator = new Intl.Collator(LOCALE, { sensitivity: "base", numeric: true });

/** The activities `routines` use, each once, by name: what the Activity filter offers. */
export function activitiesOf(routines: readonly FilterableRoutine[]): Item[] {
  const used = new Map(
    routines.flatMap(({ activityCategories }) =>
      activityCategories.map(({ id, name }) => [id, { id, name }] as const),
    ),
  );
  return [...used.values()].toSorted((a, b) => collator.compare(a.name, b.name));
}

/**
 * `filters` without what isn't offered, so that nothing out of sight narrows the list. What the
 * list offers may not be known yet, or not load: undefined takes nothing off.
 */
export const withOffered = (
  filters: RoutineFilters,
  {
    activities,
    available,
  }: { activities: readonly Item[] | undefined; available: AvailableEquipment | undefined },
): RoutineFilters => ({
  ...filters,
  fits: filters.fits && available?.kind !== "notSetUp",
  activity: filters.activity.filter(
    (id) => activities === undefined || activities.some((activity) => activity.id === id),
  ),
});

// In the address, so back, reload and a shared link restore them: each chosen value is its own
// parameter under its facet's name (`?level=beginner&level=advanced`), as in the Exercise Library.
const FITS = "fits";
const FITTING = "equipment";

export function filtersOfAddress(address: string): RoutineFilters {
  const params = new URLSearchParams(address);
  return {
    fits: params.get(FITS) === FITTING,
    time: TIMES.filter((time) => params.getAll("time").includes(time)),
    level: LEVELS.filter((level) => params.getAll("level").includes(level)),
    // Which activities are offered is known only once the routines are: see `withOffered`.
    activity: [...new Set(params.getAll("activity"))],
  };
}

/** `address` with `filters` written in, those that are off left out and the rest of it kept. */
export function addressWithFilters(address: string, filters: RoutineFilters): string {
  const params = new URLSearchParams(address);
  params.delete(FITS);
  if (filters.fits) params.set(FITS, FITTING);
  for (const facet of FACETS) {
    params.delete(facet);
    for (const value of filters[facet]) params.append(facet, value);
  }
  const written = params.toString();
  return written === "" ? "" : `?${written}`;
}
