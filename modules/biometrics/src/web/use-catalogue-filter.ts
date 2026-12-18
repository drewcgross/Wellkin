import { useState } from "react";
import { type To, useLocation, useNavigate } from "react-router";
import {
  addressOfFilter,
  type CatalogueKnown,
  filterOfAddress,
  searchOfState,
  stateWithSearch,
} from "./catalogue-address.ts";
import type { CatalogueFilter } from "./catalogue-filter.ts";

export interface CatalogueView {
  filter: CatalogueFilter;
  change: (filter: CatalogueFilter) => void;
  /** Opens a measurement with the catalogue as it is, so back and the way back return to it. */
  linkTo: (pathname: string) => { to: To; state: Record<string, unknown> };
}

/**
 * The catalogue's filter, kept with the view: its facets in the address and its search in the
 * view's history state, so opening a measurement and coming back, back, and reload all find the
 * list as the user left it, and a link can open it filtered. Changes replace the current entry
 * rather than adding one for each keystroke. The search is also held here, so opening the
 * recording sheet over the page, which replaces the state, keeps it.
 */
export function useCatalogueFilter(known: CatalogueKnown): CatalogueView {
  const location = useLocation();
  const navigate = useNavigate();
  const [search, setSearch] = useState(() => searchOfState(location.state));
  const filter = filterOfAddress(location.search, search, known);
  return {
    filter,
    change: (next) => {
      setSearch(next.search);
      void navigate(
        { search: addressOfFilter(location.search, next, known) },
        { replace: true, state: stateWithSearch(location.state, next.search) },
      );
    },
    linkTo: (pathname) => ({
      to: { pathname, search: addressOfFilter("", filter, known) },
      state: stateWithSearch(null, filter.search),
    }),
  };
}
