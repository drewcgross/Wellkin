import { LOCALE } from "@wellkin/core";
import type { AvailableEquipment } from "../../equipment-fit.ts";
import {
  EquipmentStatus,
  equipmentStatusOf,
  type RoutineNeed,
} from "../../routine/routine-equipment.ts";
import type { RoutineMuscles } from "../../routine/routine-muscles.ts";
import { type RoutineTime, shownTime } from "../../routine/time-estimate.ts";
import {
  type ChosenMuscles,
  inBodyOrder,
  muscleVerdict,
  MuscleVerdict,
  NO_MUSCLES,
} from "./routine-muscle-filter.ts";

// What narrows the routine list besides its search: the muscles, matched in
// `routine-muscle-filter.ts`, and the filters. A new filter is a field of `RoutineFilters`: a facet
// joins `FACETS` and `VALUES`; one of another kind is read, written, matched and counted beside
// `fits` and `retired`. `showRetired` alone adds routines rather than hiding any: which are listed is
// decided in `routine-listing.ts`. What it hides only because a routine doesn't say enough joins `Hidden`.

interface Item {
  id: string;
  name: string;
}

/** What the filters read of a routine. */
export interface FilterableRoutine {
  level: "beginner" | "intermediate" | "advanced" | null;
  time: RoutineTime | null;
  hasRetiredExercise: boolean;
  activityCategories: readonly Item[];
  equipment: {
    needs: readonly Pick<RoutineNeed, "alternatives">[];
    unspecified: readonly string[];
  };
  muscles: RoutineMuscles;
  /** The user's own tags on it. */
  personalTags: readonly Item[];
}

/** Up to 30 minutes, 30 to 60, over 60, and no estimate. */
export const TIMES = ["short", "medium", "long", "none"] as const;
export const LEVELS = ["beginner", "intermediate", "advanced", "unspecified"] as const;
export type TimeChoice = (typeof TIMES)[number];
export type LevelChoice = (typeof LEVELS)[number];

/** A routine passes a facet holding any one of its values, and every filter that is on. */
export interface RoutineFilters extends ChosenMuscles {
  /** Fits my equipment. */
  fits: boolean;
  time: readonly TimeChoice[];
  level: readonly LevelChoice[];
  /** Activity category ids. */
  activity: readonly string[];
  /** The user's personal tag ids. */
  tag: readonly string[];
  /** Includes a retired exercise. */
  retired: boolean;
  /** Show retired routines: they are listed too. */
  showRetired: boolean;
}
/** A filter that offers several values. */
export type RoutineFacet = Exclude<
  keyof RoutineFilters,
  "fits" | "retired" | "showRetired" | keyof ChosenMuscles
>;

export const NO_FILTERS: RoutineFilters = {
  ...NO_MUSCLES,
  fits: false,
  time: [],
  level: [],
  activity: [],
  tag: [],
  retired: false,
  showRetired: false,
};

/** Every facet, in the order the filters, the chips and the address list them. */
export const FACETS = [
  "time",
  "level",
  "activity",
  "tag",
] as const satisfies readonly RoutineFacet[];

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
  tag: ({ personalTags }) => personalTags.map(({ id }) => id),
};

/**
 * How many routines are hidden only because they don't say enough, by what they don't say: each
 * once, under its muscles when it says neither.
 */
export interface Hidden {
  muscles: number;
  equipment: number;
}

/** The routines `filters` keep, in their order, and how many more might fit but don't say. */
export function filterRoutines<T extends FilterableRoutine>(
  routines: readonly T[],
  filters: RoutineFilters,
  available: AvailableEquipment | undefined,
): { shown: T[]; hidden: Hidden } {
  const found = routines.filter(
    (routine) =>
      (!filters.retired || routine.hasRetiredExercise) &&
      FACETS.every((facet) => {
        const chosen: readonly string[] = filters[facet];
        return (
          chosen.length === 0 || VALUES[facet](routine).some((value) => chosen.includes(value))
        );
      }),
  );
  // A routine without exercises needs nothing, so it is kept, though its row claims no status.
  const statusOf = ({ equipment }: T) =>
    !filters.fits || available === undefined || available.kind === "notSetUp"
      ? EquipmentStatus.Fits
      : equipmentStatusOf(equipment, available);
  const shown: T[] = [];
  const hidden: Hidden = { muscles: 0, equipment: 0 };
  for (const routine of found) {
    const verdict = muscleVerdict(routine.muscles, filters);
    const status = statusOf(routine);
    const fits = status === EquipmentStatus.Fits || status === EquipmentStatus.NoEquipment;
    const mayFit = status === EquipmentStatus.NotFullySpecified;
    if (verdict === MuscleVerdict.Hidden || !(fits || mayFit)) continue;
    if (verdict === MuscleVerdict.Unknown) hidden.muscles += 1;
    else if (mayFit) hidden.equipment += 1;
    else shown.push(routine);
  }
  return { shown, hidden };
}

/** How many muscles are chosen, to work or to avoid. */
export const musclesOn = ({ work, avoid }: ChosenMuscles): number => work.length + avoid.length;

/**
 * How many filters are on besides the muscles, which are chosen in a place of their own: a facet
 * counts once, however many of its values are chosen.
 */
export const filtersOn = (filters: RoutineFilters): number =>
  (filters.fits ? 1 : 0) +
  (filters.retired ? 1 : 0) +
  (filters.showRetired ? 1 : 0) +
  FACETS.filter((facet) => filters[facet].length > 0).length;

/** Whether anything chosen changes what is listed. */
export const isNarrowed = (filters: RoutineFilters): boolean =>
  filtersOn(filters) + musclesOn(filters) > 0;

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

/** What the filters offer that depends on the routines. */
export interface Offered {
  activities: readonly Item[];
  tags: readonly Item[];
}

/** Each once, by name. */
function distinct(items: readonly Item[]): Item[] {
  const used = new Map(items.map(({ id, name }) => [id, { id, name }] as const));
  return [...used.values()].toSorted((a, b) => collator.compare(a.name, b.name));
}

/** The activities `routines` use and the user's tags on them. */
export const offeredBy = (routines: readonly FilterableRoutine[]): Offered => ({
  activities: distinct(routines.flatMap(({ activityCategories }) => activityCategories)),
  tags: distinct(routines.flatMap(({ personalTags }) => personalTags)),
});

const among = (chosen: readonly string[], items: readonly Item[] | undefined) =>
  items === undefined ? chosen : chosen.filter((id) => items.some((item) => item.id === id));

/**
 * `filters` without what isn't offered, so that nothing out of sight narrows the list. What the
 * list offers may not be known yet, or not load: undefined takes nothing off.
 */
export function withOffered(
  filters: RoutineFilters,
  offered: Offered | undefined,
  available: AvailableEquipment | undefined,
): RoutineFilters {
  return {
    ...filters,
    fits: filters.fits && available?.kind !== "notSetUp",
    activity: among(filters.activity, offered?.activities),
    tag: among(filters.tag, offered?.tags),
  };
}

// In the address, so back, reload and a shared link restore them: each chosen value is its own
// parameter under its facet's name (`?level=beginner&level=advanced`), as in the Exercise Library.
const FITS = "fits";
const FITTING = "equipment";
const INCLUDES = "includes";
const RETIRED = "retired";
const SHOW_RETIRED = "retired";
const SHOWN = "1";

export function filtersOfAddress(address: string): RoutineFilters {
  const params = new URLSearchParams(address);
  const work = inBodyOrder(params.getAll("work"));
  return {
    work,
    avoid: inBodyOrder(params.getAll("avoid")).filter((id) => !work.includes(id)),
    fits: params.get(FITS) === FITTING,
    time: TIMES.filter((time) => params.getAll("time").includes(time)),
    level: LEVELS.filter((level) => params.getAll("level").includes(level)),
    // Which of these are offered is known only once the routines are: see `withOffered`.
    activity: [...new Set(params.getAll("activity"))],
    tag: [...new Set(params.getAll("tag"))],
    retired: params.get(INCLUDES) === RETIRED,
    showRetired: params.get(SHOW_RETIRED) === SHOWN,
  };
}

/** `address` with `filters` written in, those that are off left out and the rest of it kept. */
export function addressWithFilters(address: string, filters: RoutineFilters): string {
  const params = new URLSearchParams(address);
  for (const mode of ["work", "avoid"] as const) {
    params.delete(mode);
    for (const id of filters[mode]) params.append(mode, id);
  }
  params.delete(FITS);
  if (filters.fits) params.set(FITS, FITTING);
  for (const facet of FACETS) {
    params.delete(facet);
    for (const value of filters[facet]) params.append(facet, value);
  }
  params.delete(INCLUDES);
  if (filters.retired) params.set(INCLUDES, RETIRED);
  params.delete(SHOW_RETIRED);
  if (filters.showRetired) params.set(SHOW_RETIRED, SHOWN);
  const written = params.toString();
  return written === "" ? "" : `?${written}`;
}
