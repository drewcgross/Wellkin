import { useLayoutEffect, useRef, useState } from "react";
import { type To, useLocation, useNavigate } from "react-router";
import {
  addressOfFacets,
  addressWithFits,
  addressWithRetired,
  addressWithShow,
  type CatalogueShow,
  facetsOfAddress,
  fitsOfAddress,
  retiredOfAddress,
  showOfAddress,
} from "./catalogue-address.ts";
import {
  type ExerciseFacets,
  type FacetChoices,
  type FacetOptions,
  NO_FACETS,
} from "./exercise-filter.ts";

/** The history state key that keeps the library's search with the view, out of the address. */
const SEARCH = "catalogueSearch";

/** The library's search kept in a view's history state, or none. */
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

export interface CatalogueView {
  search: string;
  facets: ExerciseFacets;
  /** All or Favourites: not a filter, so neither Clear filters nor the count of filters on touches it. */
  show: CatalogueShow;
  /** Fits my equipment: behind Filters, leading them, so it counts as one and Clear filters turns it off. */
  fits: boolean;
  /** Show retired: behind Filters, so it counts as one and Clear filters turns it off. */
  retired: boolean;
  changeSearch: (search: string) => void;
  /** Changes some facets, keeping the rest as the last change left them. */
  changeFacets: (patch: FacetChoices) => void;
  changeShow: (show: CatalogueShow) => void;
  changeFits: (fits: boolean) => void;
  changeRetired: (retired: boolean) => void;
  /** Turns Fits my equipment, every facet and Show retired off: what is behind Filters. */
  clearFilters: () => void;
  /**
   * Clears the search, turns every facet, Show retired and Fits my equipment off: the reset when
   * nothing matches. All or Favourites stays.
   */
  clearAll: () => void;
  /** Opens an exercise with the library as it is, so back and the way back return to it. */
  linkTo: (pathname: string) => { to: To; state: Record<string, unknown> };
}

interface View {
  search: string;
  facets: ExerciseFacets;
  address: string;
}

/**
 * The library's view: its facets and All or Favourites in the address, its search in the view's
 * history state, so opening an exercise and coming back, back, and reload all find the list as
 * the user left it, and a link can open it filtered, while what the user writes never enters the
 * address. Changes replace the current entry rather than adding one for each keystroke or tick.
 * `options` are the values the library offers; the address's others are ignored.
 *
 * A change applies to the view the last change asked for, not the one last rendered: the router
 * renders a navigation later, so two quick changes (a muscle group, then an equipment item) would
 * otherwise each start from the same view, and the second would undo the first.
 */
export function useCatalogueView(options: FacetOptions): CatalogueView {
  const location = useLocation();
  const navigate = useNavigate();
  const [search, setSearch] = useState(() => searchOfState(location.state));
  const facets = facetsOfAddress(location.search, options);
  // The view as the last change left it. Only a new location resets it: a render for the search
  // alone still shows the address from before a pending change.
  const latest = useRef<View & { key: string }>({
    key: location.key,
    search,
    facets,
    address: location.search,
  });
  useLayoutEffect(() => {
    if (latest.current.key !== location.key) {
      latest.current = { key: location.key, search, facets, address: location.search };
    }
  });
  const change = (patch: {
    search?: string;
    facets?: Required<FacetChoices>;
    show?: CatalogueShow;
    fits?: boolean;
    retired?: boolean;
  }) => {
    const filtered = addressOfFacets(latest.current.address, patch.facets ?? latest.current.facets);
    const shown = patch.show === undefined ? filtered : addressWithShow(filtered, patch.show);
    const fitted = patch.fits === undefined ? shown : addressWithFits(shown, patch.fits);
    const address =
      patch.retired === undefined ? fitted : addressWithRetired(fitted, patch.retired);
    const next = {
      ...latest.current,
      search: patch.search ?? latest.current.search,
      address,
      facets: facetsOfAddress(address, options),
    };
    latest.current = next;
    setSearch(next.search);
    void navigate(
      { search: next.address },
      { replace: true, state: stateWithSearch(location.state, next.search) },
    );
  };
  return {
    search,
    facets,
    show: showOfAddress(location.search),
    fits: fitsOfAddress(location.search),
    retired: retiredOfAddress(location.search),
    changeSearch: (next) => change({ search: next }),
    changeFacets: (patch) => change({ facets: { ...latest.current.facets, ...patch } }),
    changeShow: (show) => change({ show }),
    changeFits: (fits) => change({ fits }),
    changeRetired: (retired) => change({ retired }),
    clearFilters: () => change({ facets: NO_FACETS, fits: false, retired: false }),
    clearAll: () => change({ search: "", facets: NO_FACETS, fits: false, retired: false }),
    linkTo: (pathname) => ({
      to: { pathname, search: addressOfFacets(location.search, facets) },
      state: stateWithSearch(null, search),
    }),
  };
}
