import { useLayoutEffect, useRef, useState } from "react";
import { NavigationType, type To, useLocation, useNavigate, useNavigationType } from "react-router";
import { z } from "zod";
import { ROUTINES_PATH, routinePath } from "../paths.ts";
import {
  addressWithFilters,
  filtersOfAddress,
  NO_FILTERS,
  type RoutineFilters,
} from "./routine-filters.ts";

/** All the routines, or only the user's own: not a filter. */
export type RoutineShow = "all" | "yours";

/** The address parameter that keeps All or Yours; absent is All. */
const SHOW = "show";

/** What the view keeps in history state: what the user wrote never enters the address. */
const kept = z.object({
  /** The list's search. */
  routineSearch: z.string().catch(""),
  /** The routines listed when one was opened, in order: what previous and next follow. */
  routineResults: z.array(z.string()).catch([]),
});
type Kept = z.infer<typeof kept>;

const keptIn = (state: unknown): Kept => {
  const read = kept.safeParse(state);
  return read.success ? read.data : { routineSearch: "", routineResults: [] };
};

const showOf = (address: string): RoutineShow =>
  new URLSearchParams(address).get(SHOW) === "yours" ? "yours" : "all";

const addressOf = (address: string, show: RoutineShow): string => {
  const params = new URLSearchParams(address);
  if (show === "all") params.delete(SHOW);
  else params.set(SHOW, show);
  const written = params.toString();
  return written === "" ? "" : `?${written}`;
};

/** The list from its start, narrowed by `filters` alone: a new view, not the one left behind. */
export const listWith = (filters: Partial<RoutineFilters>): ViewLink => ({
  to: {
    pathname: ROUTINES_PATH,
    search: addressWithFilters("", { ...NO_FILTERS, ...filters }),
  },
  state: { routineSearch: "", routineResults: [] },
});

interface View {
  search: string;
  show: RoutineShow;
  filters: RoutineFilters;
}

/** Where a link in the view leads, and the state that keeps the view with it. */
export interface ViewLink {
  to: To;
  state: Kept;
}

/**
 * The Routines tab's view, kept across the list and a routine's page: All or Yours and the filters
 * in the address; the search, and the results a routine was opened from, in history state. So
 * back, the way back, reload and previous and next all find the list as the user left it, and a
 * routine opened by a link of its own has no results to follow. A change replaces the current
 * entry and applies to the view the last change asked for: the router renders a navigation later,
 * so two quick changes would otherwise each start from the same view.
 */
export function useRoutinesView() {
  const location = useLocation();
  const navigate = useNavigate();
  const { routineSearch, routineResults } = keptIn(location.state);
  const show = showOf(location.search);
  const filters = filtersOfAddress(location.search);
  // The field shows what is typed at once, not when the navigation lands.
  const [search, setSearch] = useState(routineSearch);
  // Its own changes replace the entry. Any other way here brings the search it was kept with.
  const replaced = useNavigationType() === NavigationType.Replace;
  const [entry, setEntry] = useState(location.key);
  if (entry !== location.key) {
    setEntry(location.key);
    if (!replaced) setSearch(routineSearch);
  }
  // The view as the last change left it. Only a new location resets it: a render for the search
  // alone still shows the address from before a pending change.
  const latest = useRef({ key: location.key, search, show, filters });
  useLayoutEffect(() => {
    if (latest.current.key !== location.key) {
      latest.current = { key: location.key, search, show, filters };
    }
  });

  const change = (patch: (was: View) => Partial<View>) => {
    const next = { ...latest.current, ...patch(latest.current) };
    latest.current = next;
    setSearch(next.search);
    void navigate(
      { search: addressWithFilters(addressOf(location.search, next.show), next.filters) },
      { replace: true, state: { routineSearch: next.search, routineResults: [] } satisfies Kept },
    );
  };
  return {
    search,
    show,
    /** As the address has them: which of their values are offered, the list decides. */
    filters,
    /** The results the open routine came from, in order; empty when it was opened directly. */
    results: routineResults,
    changeSearch: (next: string) => change(() => ({ search: next })),
    changeFilters: (next: (was: RoutineFilters) => RoutineFilters) =>
      change((was) => ({ filters: next(was.filters) })),
    clearFilters: () => change(() => ({ filters: NO_FILTERS })),
    /** Every routine again: no search, no filters, and All. */
    clear: () => change(() => ({ search: "", show: "all", filters: NO_FILTERS })),
    changeShow: (next: RoutineShow) => change(() => ({ show: next })),
    /** Opens a routine among `results`, keeping the view. */
    linkTo: (id: string, results: readonly string[]): ViewLink => ({
      to: { pathname: routinePath(id), search: location.search },
      state: { routineSearch: search, routineResults: [...results] },
    }),
    /** The list as the user left it. */
    list: {
      to: { pathname: ROUTINES_PATH, search: location.search },
      state: { routineSearch: search, routineResults: [] },
    } satisfies ViewLink,
  };
}
export type RoutinesView = ReturnType<typeof useRoutinesView>;
