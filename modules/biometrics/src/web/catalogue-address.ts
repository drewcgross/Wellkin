import { ANY, type CatalogueFilter, NO_FILTER } from "./catalogue-filter.ts";

/** What the catalogue's address is read against: the user's own measurements. */
export interface CatalogueKnown {
  /** Some measurement has readings, so the catalogue starts on Recorded. */
  anyReadings: boolean;
  /** The categories the user's measurements fall in; any other leaves the category unfiltered. */
  categories: readonly Exclude<CatalogueFilter["category"], typeof ANY>[];
}

const CATEGORY = "category";
const ORIGIN = "origin";
const GROUP = "group";
/** Recorded or All: `recorded` or `all`. */
const SHOW = "show";

const ORIGINS = ["standard", "custom"] as const;

/** Recorded by default once the user has readings, except for a tracking group, which shows all its members. */
const recordedByDefault = (group: string, known: CatalogueKnown) =>
  known.anyReadings && group === ANY;

/**
 * The catalogue filter an address describes, with `search` from outside it: the facets are part
 * of the address, so back, reload and a shared link restore them, while the search may hold what
 * the user wrote and never enters it. A facet missing, or with a value it doesn't know, takes its
 * default.
 */
export function filterOfAddress(
  address: string,
  search: string,
  known: CatalogueKnown,
): CatalogueFilter {
  const params = new URLSearchParams(address);
  const group = params.get(GROUP) || ANY;
  const show = params.get(SHOW);
  return {
    search,
    category: known.categories.find((category) => category === params.get(CATEGORY)) ?? ANY,
    origin: ORIGINS.find((origin) => origin === params.get(ORIGIN)) ?? ANY,
    group,
    withReadingsOnly: show === "recorded" || (show !== "all" && recordedByDefault(group, known)),
    showChosen: show === "recorded" || show === "all",
  };
}

/**
 * `address` with the filter's facets written in, leaving out defaults and keeping its other
 * parameters. Recorded or All, once chosen, is written even when it is the default, so a later
 * default doesn't overturn it.
 */
export function addressOfFilter(
  address: string,
  filter: CatalogueFilter,
  known: CatalogueKnown,
): string {
  const params = new URLSearchParams(address);
  // Each facet's name, value and the default it is left out at; a chosen Recorded or All has none.
  const facets: [string, string, string | null][] = [
    [CATEGORY, filter.category, NO_FILTER.category],
    [ORIGIN, filter.origin, NO_FILTER.origin],
    [GROUP, filter.group, NO_FILTER.group],
    [
      SHOW,
      filter.withReadingsOnly ? "recorded" : "all",
      filter.showChosen ? null : recordedByDefault(filter.group, known) ? "recorded" : "all",
    ],
  ];
  for (const [name, value, fallback] of facets) {
    if (value === fallback) params.delete(name);
    else params.set(name, value);
  }
  const written = params.toString();
  return written === "" ? "" : `?${written}`;
}

/** The history state key that keeps the catalogue's search with the view, out of the address. */
const SEARCH = "catalogueSearch";

/** The catalogue's search kept in a view's history state, or none. */
export const searchOfState = (state: unknown): string =>
  typeof state === "object" &&
  state !== null &&
  SEARCH in state &&
  typeof state[SEARCH] === "string"
    ? state[SEARCH]
    : "";

/** History state that keeps `search` with the view, alongside what else the state holds. */
export const stateWithSearch = (state: unknown, search: string): Record<string, unknown> => ({
  ...(typeof state === "object" && state !== null ? state : {}),
  [SEARCH]: search,
});
