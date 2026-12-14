import type { Measure } from "./display.ts";

/** "Any" leaves that facet unfiltered. */
export const ANY = "any";

/** What the measure list shows: every facet combines with the others and with the search. */
export interface CatalogueFilter {
  search: string;
  category: Measure["category"] | typeof ANY;
  origin: Measure["origin"] | typeof ANY;
  withReadingsOnly: boolean;
}

export const NO_FILTER: CatalogueFilter = {
  search: "",
  category: ANY,
  origin: ANY,
  withReadingsOnly: false,
};

export const isFiltered = (filter: CatalogueFilter) =>
  filter.search.trim() !== "" ||
  filter.category !== ANY ||
  filter.origin !== ANY ||
  filter.withReadingsOnly;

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

/** The measures `filter` keeps, in their order. Search matches the name or the description. */
export function filterMeasures(
  measures: readonly Measure[],
  filter: CatalogueFilter,
  textOf: (measure: Measure) => MeasureText,
): Measure[] {
  const words = folded(filter.search).split(/\s+/).filter(Boolean);
  return measures.filter((measure) => {
    if (filter.category !== ANY && measure.category !== filter.category) return false;
    if (filter.origin !== ANY && measure.origin !== filter.origin) return false;
    if (filter.withReadingsOnly && !measure.hasReadings) return false;
    if (words.length === 0) return true;
    const { name, description } = textOf(measure);
    const haystack = folded(`${name} ${description}`);
    return words.every((word) => haystack.includes(word));
  });
}

/** Measures grouped by category, groups in order of each category's first measure. */
export function byCategory(measures: readonly Measure[]) {
  const groups = new Map<Measure["category"], Measure[]>();
  for (const measure of measures) {
    groups.set(measure.category, [...(groups.get(measure.category) ?? []), measure]);
  }
  return [...groups].map(([category, items]) => ({ category, items }));
}
