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
const SHOWS = ["recorded", "all"] as const;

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
  return {
    search,
    category: known.categories.find((category) => category === params.get(CATEGORY)) ?? ANY,
    origin: ORIGINS.find((origin) => origin === params.get(ORIGIN)) ?? ANY,
    group: params.get(GROUP) || ANY,
    show: SHOWS.find((show) => show === params.get(SHOW)) ?? "default",
  };
}

/**
 * `address` with the filter's facets written in, leaving out defaults and keeping its other
 * parameters. Recorded or All, once chosen, is written even when it matches today's default, so a
 * later default doesn't overturn it.
 */
export function addressOfFilter(address: string, filter: CatalogueFilter): string {
  const params = new URLSearchParams(address);
  // Each facet's name, value and the default it is left out at.
  const facets: [string, string, string][] = [
    [CATEGORY, filter.category, NO_FILTER.category],
    [ORIGIN, filter.origin, NO_FILTER.origin],
    [GROUP, filter.group, NO_FILTER.group],
    [SHOW, filter.show, NO_FILTER.show],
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
