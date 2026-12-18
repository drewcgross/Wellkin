import { useLayoutEffect, useRef, useState } from "react";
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
  /** Changes some of the filter, keeping the rest as the last change left it. */
  change: (patch: Partial<CatalogueFilter>) => void;
  /** Opens a measurement with the catalogue as it is, so back and the way back return to it. */
  linkTo: (pathname: string) => { to: To; state: Record<string, unknown> };
}

/**
 * The catalogue's filter, kept with the view: its facets in the address and its search in the
 * view's history state, so opening a measurement and coming back, back, and reload all find the
 * list as the user left it, and a link can open it filtered. Changes replace the current entry
 * rather than adding one for each keystroke. The search is also held here, so opening the
 * recording sheet over the page, which replaces the state, keeps it.
 *
 * A change applies to the filter the last change asked for, not the one last rendered: the router
 * renders a navigation later, so two quick changes (All, then typing a search) would otherwise
 * each start from the same filter, and the second would undo the first.
 */
export function useCatalogueFilter(known: CatalogueKnown): CatalogueView {
  const location = useLocation();
  const navigate = useNavigate();
  const [search, setSearch] = useState(() => searchOfState(location.state));
  const filter = filterOfAddress(location.search, search, known);
  // The view as the last change left it. Only a new location resets it: a render for the search
  // alone still shows the address from before a pending change.
  const latest = useRef({ key: location.key, filter, address: location.search });
  useLayoutEffect(() => {
    if (latest.current.key !== location.key) {
      latest.current = { key: location.key, filter, address: location.search };
    }
  });
  return {
    filter,
    change: (patch) => {
      const next = { ...latest.current.filter, ...patch };
      const address = addressOfFilter(latest.current.address, next, known);
      latest.current = { ...latest.current, filter: next, address };
      setSearch(next.search);
      void navigate(
        { search: address },
        { replace: true, state: stateWithSearch(location.state, next.search) },
      );
    },
    linkTo: (pathname) => ({
      to: { pathname, search: addressOfFilter("", filter, known) },
      state: stateWithSearch(null, filter.search),
    }),
  };
}
