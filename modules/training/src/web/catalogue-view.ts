import { useState } from "react";
import { type To, useLocation, useNavigate } from "react-router";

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

/** All the library, or only the user's favourites. */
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

export interface CatalogueView {
  search: string;
  changeSearch: (search: string) => void;
  show: CatalogueShow;
  changeShow: (show: CatalogueShow) => void;
  /** Opens an exercise with the library as it is, so back and the way back return to it. */
  linkTo: (pathname: string) => { to: To; state: Record<string, unknown> };
}

/**
 * The library's search, kept in the view's history state: what the user writes never enters the
 * address, yet opening an exercise and coming back, back, and reload all find the list as they
 * left it. Changes replace the current entry rather than adding one for each keystroke. All or
 * Favourites, like a filter, lives in the address, and the address's other parameters are kept.
 */
export function useCatalogueView(): CatalogueView {
  const location = useLocation();
  const navigate = useNavigate();
  const [search, setSearch] = useState(() => searchOfState(location.state));
  return {
    search,
    changeSearch: (next) => {
      setSearch(next);
      void navigate(
        { search: location.search },
        { replace: true, state: stateWithSearch(location.state, next) },
      );
    },
    show: showOfAddress(location.search),
    changeShow: (show) => {
      void navigate(
        { search: addressWithShow(location.search, show) },
        { replace: true, state: stateWithSearch(location.state, search) },
      );
    },
    linkTo: (pathname) => ({
      to: { pathname, search: location.search },
      state: stateWithSearch(null, search),
    }),
  };
}
