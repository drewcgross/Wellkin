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
