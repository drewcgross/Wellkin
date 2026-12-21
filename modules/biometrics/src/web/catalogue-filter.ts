import type { Measurement } from "./display.ts";

/** "Any" leaves that facet unfiltered. */
export const ANY = "any";

/** A standard measurement's category, or `custom`: custom measurements have none and are listed apart. */
export type CatalogueSection = Extract<Measurement, { origin: "standard" }>["category"] | "custom";

export const sectionOf = (measurement: Measurement): CatalogueSection =>
  measurement.origin === "standard" ? measurement.category : "custom";

/** What the measurement list shows: every facet combines with the others and with the search. */
export interface CatalogueFilter {
  search: string;
  category: Extract<Measurement, { origin: "standard" }>["category"] | typeof ANY;
  origin: Measurement["origin"] | typeof ANY;
  /**
   * Recorded or All as the user chose it, which holds when the default changes (their first
   * reading turns the default to Recorded), or `default` until they choose.
   */
  show: "recorded" | "all" | "default";
  /** A tracking group's id: only its members, in the group's order. */
  group: string;
}

export const NO_FILTER: CatalogueFilter = {
  search: "",
  category: ANY,
  origin: ANY,
  show: "default",
  group: ANY,
};

/**
 * Whether the list shows recorded measurements alone. The default is Recorded once the user has
 * readings and All before, so the list never starts empty; a tracking group shows all its members
 * by default, recorded or not.
 */
export const showsRecorded = (filter: CatalogueFilter, known: { anyReadings: boolean }) =>
  filter.show === "default"
    ? known.anyReadings && filter.group === ANY
    : filter.show === "recorded";

/**
 * Whether search or a facet narrows the list. Recorded or All is not one: it is which measurements
 * to browse.
 */
export const isFiltered = (filter: CatalogueFilter) =>
  filter.search.trim() !== "" ||
  filter.category !== ANY ||
  filter.origin !== ANY ||
  filter.group !== ANY;

// Case- and accent-insensitive, so "creme" finds "crème".
const folded = (value: string) =>
  value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLocaleLowerCase();

/** A measurement's text as the user reads it, which is what search matches. */
export interface MeasurementText {
  name: string;
  description: string;
}

/** The ids of a tracking group's members, in order. */
export interface GroupMembers {
  id: string;
  members: readonly string[];
}

/**
 * The measurements `filter` keeps, in catalogue order, or in the tracking group's order when it picks one of
 * `groups`. Search matches the name or the description. Recorded or All left to the default reads it
 * from `measurements`.
 */
export function filterMeasurements(
  measurements: readonly Measurement[],
  filter: CatalogueFilter,
  textOf: (measurement: Measurement) => MeasurementText,
  groups: readonly GroupMembers[] = [],
): Measurement[] {
  const words = folded(filter.search).split(/\s+/).filter(Boolean);
  const recordedOnly = showsRecorded(filter, {
    anyReadings: measurements.some(({ hasReadings }) => hasReadings),
  });
  const group = groups.find(({ id }) => id === filter.group);
  const candidates = group
    ? group.members.flatMap((member) => measurements.filter(({ id }) => id === member))
    : measurements;
  return candidates.filter((measurement) => {
    if (filter.category !== ANY && sectionOf(measurement) !== filter.category) return false;
    if (filter.origin !== ANY && measurement.origin !== filter.origin) return false;
    if (recordedOnly && !measurement.hasReadings) return false;
    if (words.length === 0) return true;
    const { name, description } = textOf(measurement);
    const haystack = folded(`${name} ${description}`);
    return words.every((word) => haystack.includes(word));
  });
}

/**
 * Measurements grouped by category, custom measurements together, tracking groups in order of each one's first
 * measurement (custom measurements are listed last).
 */
export function byCategory(measurements: readonly Measurement[]) {
  const sections = new Map<CatalogueSection, Measurement[]>();
  for (const measurement of measurements) {
    const section = sectionOf(measurement);
    sections.set(section, [...(sections.get(section) ?? []), measurement]);
  }
  return [...sections].map(([category, items]) => ({ category, items }));
}
