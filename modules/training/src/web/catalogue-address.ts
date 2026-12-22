import {
  type ExerciseFacets,
  FACETS,
  type Facet,
  type FacetChoices,
  type FacetOptions,
} from "./exercise-filter.ts";

// The library's facets in the address, so back, reload and a shared link restore them. Each
// chosen value is its own parameter under the facet's name (`?muscle=lats&muscle=glutes`); values
// are ids, never names. The search never enters the address: see `catalogue-view.ts`.

const idsOf = (options: FacetOptions, facet: Facet): readonly string[] =>
  facet === "origin" ? options.origin : options[facet].map(({ id }) => id);

/**
 * The facets `address` chooses, each value once and in the order written. A value the library
 * doesn't offer, such as an item no exercise uses any more, is dropped, so it never narrows the
 * list to nothing out of sight.
 */
export function facetsOfAddress(address: string, options: FacetOptions): ExerciseFacets {
  const params = new URLSearchParams(address);
  const read = (facet: Facet) => {
    const offered = idsOf(options, facet);
    return [...new Set(params.getAll(facet))].filter((value) => offered.includes(value));
  };
  return {
    activity: read("activity"),
    family: read("family"),
    muscle: read("muscle"),
    uses: read("uses"),
    origin: options.origin.filter((origin) => read("origin").includes(origin)),
    // Only the user's own tags are offered, so another user's tag id never matches.
    tag: read("tag"),
  };
}

/** `address` with `facets` written in, facets turned off left out and its other parameters kept. */
export function addressOfFacets(address: string, facets: FacetChoices): string {
  const params = new URLSearchParams(address);
  for (const facet of FACETS) {
    params.delete(facet);
    for (const value of facets[facet] ?? []) params.append(facet, value);
  }
  const written = params.toString();
  return written === "" ? "" : `?${written}`;
}

/** All the library, or only the user's favourites: not a filter, so Clear filters keeps it. */
export type CatalogueShow = "all" | "favourites";

/** The address parameter that keeps All or Favourites; absent is All. */
const SHOW = "show";

/** All or Favourites as `address` keeps it: anything but `favourites` is All. */
export const showOfAddress = (address: string): CatalogueShow =>
  new URLSearchParams(address).get(SHOW) === "favourites" ? "favourites" : "all";

/** `address` keeping `show`, and its other parameters as they were. */
export function addressWithShow(address: string, show: CatalogueShow): string {
  const params = new URLSearchParams(address);
  if (show === "all") params.delete(SHOW);
  else params.set(SHOW, show);
  const written = params.toString();
  return written === "" ? "" : `?${written}`;
}

/** The address parameter that turns Fits my equipment on; absent is off. */
const FITS = "fits";
const FITS_ON = "equipment";

/** Whether `address` turns Fits my equipment on. Not a facet: Clear filters keeps it. */
export const fitsOfAddress = (address: string): boolean =>
  new URLSearchParams(address).get(FITS) === FITS_ON;

/** `address` with Fits my equipment `on` or off, and its other parameters as they were. */
export function addressWithFits(address: string, on: boolean): string {
  const params = new URLSearchParams(address);
  if (on) params.set(FITS, FITS_ON);
  else params.delete(FITS);
  const written = params.toString();
  return written === "" ? "" : `?${written}`;
}

/** The address parameter that lists the user's retired exercises too; absent is off. */
const RETIRED = "retired";
const RETIRED_ON = "1";

/** Whether `address` lists retired exercises too. Behind Filters, so Clear filters turns it off. */
export const retiredOfAddress = (address: string): boolean =>
  new URLSearchParams(address).get(RETIRED) === RETIRED_ON;

/** `address` with Show retired `on` or off, and its other parameters as they were. */
export function addressWithRetired(address: string, on: boolean): string {
  const params = new URLSearchParams(address);
  if (on) params.set(RETIRED, RETIRED_ON);
  else params.delete(RETIRED);
  const written = params.toString();
  return written === "" ? "" : `?${written}`;
}
