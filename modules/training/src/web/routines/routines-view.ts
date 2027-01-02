import type { Destination } from "@wellkin/core/web";
import { useLayoutEffect, useRef, useState } from "react";
import { NavigationType, type To, useLocation, useNavigate, useNavigationType } from "react-router";
import { z } from "zod";
import type { TrainingText } from "../training-text.ts";
import {
  addressWithFilters,
  filtersOfAddress,
  isNarrowed,
  NO_FILTERS,
  type RoutineFilters,
} from "./routine-filters.ts";
import { useRoutineScope } from "./routine-scope.tsx";

/** All the routines, only the user's own, or only their favourites: not a filter. */
export const SHOWS = ["all", "yours", "favourites"] as const;
export type RoutineShow = (typeof SHOWS)[number];

/** The address parameter that keeps which of them; absent is All. */
const SHOW = "show";

/**
 * The address parameter that keeps the routine whose primary muscles are tinted where muscles are
 * chosen. It narrows nothing: it is where the user came from.
 */
const MUSCLES_OF = "muscles-of";

/** The address parameter that keeps the group of routines open, or that a routine is open in. */
const GROUP = "group";

/** `address` with group `id` open, or none for null. */
const inGroup = (address: string, id: string | null): string => {
  const params = new URLSearchParams(address);
  if (id === null) params.delete(GROUP);
  else params.set(GROUP, id);
  const written = params.toString();
  return written === "" ? "" : `?${written}`;
};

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

const showOf = (address: string): RoutineShow => {
  const written = new URLSearchParams(address).get(SHOW);
  return SHOWS.find((show) => show === written) ?? "all";
};

const addressOf = (address: string, { show, musclesOf }: Omit<View, "search">): string => {
  const params = new URLSearchParams(address);
  if (show === "all") params.delete(SHOW);
  else params.set(SHOW, show);
  if (musclesOf === null) params.delete(MUSCLES_OF);
  else params.set(MUSCLES_OF, musclesOf);
  const written = params.toString();
  return written === "" ? "" : `?${written}`;
};

/** The list at `listPath` from its start, narrowed by `filters` alone: not the one left behind. */
export const listWith = (listPath: string, filters: Partial<RoutineFilters>): ViewLink => ({
  to: {
    pathname: listPath,
    search: addressWithFilters("", { ...NO_FILTERS, ...filters }),
  },
  state: { routineSearch: "", routineResults: [] },
});

/** The same with nothing narrowing it, the primary muscles of routine `id` tinted. */
export const listFromMusclesOf = (listPath: string, id: string): ViewLink => ({
  to: {
    pathname: listPath,
    search: addressOf("", { show: "all", filters: NO_FILTERS, musclesOf: id }),
  },
  state: { routineSearch: "", routineResults: [] },
});

interface View {
  search: string;
  show: RoutineShow;
  filters: RoutineFilters;
  /** The routine whose primary muscles are tinted, or null. */
  musclesOf: string | null;
}

/** Where a link in the view leads, and the state that keeps the view with it. */
export interface ViewLink {
  to: To;
  state: Kept;
}

/**
 * The Routines tab's view, kept across the list and a routine's page: All, Yours or Favourites, the filters
 * and the routine whose muscles are tinted in the address; the search, and the results a routine was opened from, in history state. So
 * back, the way back, reload and previous and next all find the list as the user left it, and a
 * routine opened by a link of its own has no results to follow. A change replaces the current
 * entry and applies to the view the last change asked for: the router renders a navigation later,
 * so two quick changes would otherwise each start from the same view.
 */
export function useRoutinesView() {
  const { system, listPath, routinePath } = useRoutineScope();
  const location = useLocation();
  const navigate = useNavigate();
  const { routineSearch, routineResults } = keptIn(location.state);
  // Whose to show is a choice of the users' own list.
  const show = system ? "all" : showOf(location.search);
  const filters = filtersOfAddress(location.search);
  const musclesOf = new URLSearchParams(location.search).get(MUSCLES_OF);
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
  const latest = useRef({ key: location.key, search, show, filters, musclesOf });
  useLayoutEffect(() => {
    if (latest.current.key !== location.key) {
      latest.current = { key: location.key, search, show, filters, musclesOf };
    }
  });

  const change = (patch: (was: View) => Partial<View>) => {
    const next = { ...latest.current, ...patch(latest.current) };
    latest.current = next;
    setSearch(next.search);
    void navigate(
      { search: addressWithFilters(addressOf(location.search, next), next.filters) },
      { replace: true, state: { routineSearch: next.search, routineResults: [] } satisfies Kept },
    );
  };
  return {
    search,
    show,
    /** As the address has them: which of their values are offered, the list decides. */
    filters,
    /** The id of the routine whose primary muscles are tinted, or null. */
    musclesOf,
    /** The id of the group of routines open, or that the open routine is read in; else null. */
    group: new URLSearchParams(location.search).get(GROUP),
    /** The results the open routine came from, in order; empty when it was opened directly. */
    results: routineResults,
    changeSearch: (next: string) => change(() => ({ search: next })),
    changeFilters: (next: (was: RoutineFilters) => RoutineFilters) =>
      change((was) => ({ filters: next(was.filters) })),
    /** The routine's muscles are chosen, or were enough to see: they are no longer tinted. */
    leaveMusclesOf: (next: (was: RoutineFilters) => RoutineFilters = (was) => was) =>
      change((was) => ({ filters: next(was.filters), musclesOf: null })),
    /** No muscles chosen and no other filter on. */
    clearFilters: () => change(() => ({ filters: NO_FILTERS })),
    /** Every routine again: no search, no muscles or filters, and All. */
    clear: () => change(() => ({ search: "", show: "all", filters: NO_FILTERS })),
    changeShow: (next: RoutineShow) => change(() => ({ show: next })),
    /** Opens a routine among `results`, keeping the view; in group `group` when it is given. */
    linkTo: (id: string, results: readonly string[], group: string | null = null): ViewLink => ({
      to: { pathname: routinePath(id), search: inGroup(location.search, group) },
      state: { routineSearch: search, routineResults: [...results] },
    }),
    /** Opens a group of routines, keeping the view. */
    linkToGroup: (id: string): ViewLink => ({
      to: { pathname: listPath, search: inGroup(location.search, id) },
      state: { routineSearch: search, routineResults: [] },
    }),
    /** The list as the user left it. */
    list: {
      to: { pathname: listPath, search: inGroup(location.search, null) },
      state: { routineSearch: search, routineResults: [] },
    } satisfies ViewLink,
  };
}
export type RoutinesView = ReturnType<typeof useRoutinesView>;

/** The way back from a page to the list as the user left it: "results" once anything narrows it. */
export const backToList = ({ list, search, show, filters }: RoutinesView): Destination => ({
  ...list,
  label: {
    key:
      search.trim() !== "" || show !== "all" || isNarrowed(filters)
        ? "modules.training.routines.backToResults"
        : "modules.training.routines.backToList",
  } satisfies TrainingText,
});
