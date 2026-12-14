import type { Measure } from "./display.ts";

/** "Any" leaves that facet unfiltered. */
export const ANY = "any";

/** A standard measure's category, or `custom`: custom measures have none and are listed apart. */
export type CatalogueSection = Extract<Measure, { origin: "standard" }>["category"] | "custom";

export const sectionOf = (measure: Measure): CatalogueSection =>
  measure.origin === "standard" ? measure.category : "custom";

/** What the measure list shows: every facet combines with the others and with the search. */
export interface CatalogueFilter {
  search: string;
  category: Extract<Measure, { origin: "standard" }>["category"] | typeof ANY;
  origin: Measure["origin"] | typeof ANY;
  withReadingsOnly: boolean;
  /** A tracking group's id: only its members, in the group's order. */
  group: string;
}

export const NO_FILTER: CatalogueFilter = {
  search: "",
  category: ANY,
  origin: ANY,
  withReadingsOnly: false,
  group: ANY,
};

export const isFiltered = (filter: CatalogueFilter) =>
  filter.search.trim() !== "" ||
  filter.category !== ANY ||
  filter.origin !== ANY ||
  filter.withReadingsOnly ||
  filter.group !== ANY;

// Case- and accent-insensitive, so "creme" finds "crème".
const folded = (value: string) =>
  value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLocaleLowerCase();

/** A measure's text as the user reads it, which is what search matches. */
export interface MeasureText {
  name: string;
  description: string;
}

/** The ids of a tracking group's members, in order. */
export interface GroupMembers {
  id: string;
  members: readonly string[];
}

/**
 * The measures `filter` keeps, in catalogue order, or in the tracking group's order when it picks one of
 * `groups`. Search matches the name or the description.
 */
export function filterMeasures(
  measures: readonly Measure[],
  filter: CatalogueFilter,
  textOf: (measure: Measure) => MeasureText,
  groups: readonly GroupMembers[] = [],
): Measure[] {
  const words = folded(filter.search).split(/\s+/).filter(Boolean);
  const group = groups.find(({ id }) => id === filter.group);
  const candidates = group
    ? group.members.flatMap((member) => measures.filter(({ id }) => id === member))
    : measures;
  return candidates.filter((measure) => {
    if (filter.category !== ANY && sectionOf(measure) !== filter.category) return false;
    if (filter.origin !== ANY && measure.origin !== filter.origin) return false;
    if (filter.withReadingsOnly && !measure.hasReadings) return false;
    if (words.length === 0) return true;
    const { name, description } = textOf(measure);
    const haystack = folded(`${name} ${description}`);
    return words.every((word) => haystack.includes(word));
  });
}

/**
 * Measures grouped by category, custom measures together, tracking groups in order of each one's first
 * measure (custom measures are listed last).
 */
export function byCategory(measures: readonly Measure[]) {
  const sections = new Map<CatalogueSection, Measure[]>();
  for (const measure of measures) {
    const section = sectionOf(measure);
    sections.set(section, [...(sections.get(section) ?? []), measure]);
  }
  return [...sections].map(([category, items]) => ({ category, items }));
}
