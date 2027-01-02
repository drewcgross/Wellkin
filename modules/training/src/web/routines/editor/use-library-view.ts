import { useQuery } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import { type PageQuery, useGroupDisclosure } from "@wellkin/core/web";
import { useMemo, useRef, useState } from "react";
import { fittingExercises } from "../../../equipment-fit.ts";
import type { Available } from "../../equipment-query.ts";
import {
  type ExerciseFacets,
  type Facet,
  type FacetOptions,
  facetOptions,
  facetsOn,
  filterExercises,
  NO_FACETS,
} from "../../exercise-filter.ts";
import { byActivity, searchExercises } from "../../exercise-search.ts";
import {
  type ExerciseSummary,
  exercisesQuery,
  systemExercisesQuery,
} from "../../exercises-query.ts";
import { withPersonalTags } from "../../personal-tags-query.ts";
import { toggled } from "../../toggled.ts";
import { useRoutineScope } from "../routine-scope.tsx";
import { useOwnMarks } from "../use-own-marks.ts";

/** The key of an activity's group: exercises that state none share one. */
export const groupKeyOf = (activity: { id: string } | null) => activity?.id ?? "unspecified";

/** What the library loads: every exercise, and what its views and filters read. */
interface Loaded {
  exercises: ExerciseSummary[];
  options: FacetOptions;
  available: Available;
}

export type LibraryShow = "all" | "favourites";

/**
 * How the library beside a routine is being looked through: its search, filters, open groups,
 * scroll position and previewed exercise, and what they leave. Kept by the editor while a routine
 * is edited, so closing the library or a preview loses none of it. It loads once `isOpen`. A system
 * routine uses system exercises only, so an administrator's holds no others.
 */
export function useLibraryView(isOpen: boolean) {
  const client = useClient();
  const { system } = useRoutineScope();
  const [search, setSearch] = useState("");
  const [show, setShow] = useState<LibraryShow>("all");
  const [facets, setFacets] = useState<ExerciseFacets>(NO_FACETS);
  const [isFitAsked, setFitAsked] = useState(false);
  const [areFiltersOpen, setFiltersOpen] = useState(false);
  const [openFacets, setOpenFacets] = useState<readonly Facet[]>([]);
  const [whole, setWhole] = useState<ReadonlySet<string>>(new Set());
  const [previewed, setPreviewed] = useState<string | null>(null);
  const scrolledTo = useRef(0);

  const everyone = useQuery({ ...exercisesQuery(client), enabled: isOpen && !system });
  const administered = useQuery({ ...systemExercisesQuery(client), enabled: isOpen && system });
  const listed = system ? administered : everyone;
  const { favourites: marked, tags, equipment, loads: markLoads } = useOwnMarks(isOpen);
  const loads = [listed, equipment, ...markLoads];
  const library = listed.data?.items;
  const exercises = useMemo(
    () => (library && tags ? withPersonalTags(library, tags, "exercise") : undefined),
    [library, tags],
  );
  const options = useMemo(() => exercises && facetOptions(exercises), [exercises]);
  const favourites = marked?.exercises;
  const available = equipment.data?.available;
  const refetch = () => Promise.all(loads.map((load) => load.refetch()));
  const query: PageQuery<Loaded> =
    exercises && options && favourites && available
      ? { status: "success", data: { exercises, options, available }, refetch }
      : { status: loads.some(({ isError }) => isError) ? "error" : "pending", refetch };

  // It narrows nothing until the user has listed their equipment: then the filters offer that.
  const isFitting = isFitAsked && available?.kind !== "notSetUp";
  const viewed = (exercises ?? []).filter(
    ({ id }) => show === "all" || favourites?.includes(id) === true,
  );
  const found = searchExercises(filterExercises(viewed, facets), search);
  const fit = isFitting && available ? fittingExercises(found, available) : undefined;
  const shown: readonly ExerciseSummary[] = fit?.fitting ?? found;
  const groups = byActivity(shown);
  const [top] = byActivity(viewed);
  // The one group the filters leave opens as a match of a search does: it is all there is to see.
  const only = groups.length === 1 && groups[0] ? groupKeyOf(groups[0].activity) : "";
  const disclosure = useGroupDisclosure(
    search.trim() || only,
    // One group open at first, so every other's heading is in reach.
    (key) => top !== undefined && key === groupKeyOf(top.activity),
  );

  const clearFilters = () => {
    setFacets(NO_FACETS);
    setFitAsked(false);
  };
  return {
    query,
    search,
    setSearch,
    show,
    setShow,
    facets,
    toggleFacet: (facet: Exclude<Facet, "origin">, value: string) =>
      setFacets((was) => ({ ...was, [facet]: toggled(was[facet], value) })),
    isFitting,
    setFitting: setFitAsked,
    /** How many filters are on: a facet counts once, however many of its values are chosen. */
    filtersOn: facetsOn(facets) + (isFitting ? 1 : 0),
    clearFilters,
    clearAll: () => {
      clearFilters();
      setSearch("");
    },
    areFiltersOpen,
    setFiltersOpen,
    isFacetOpen: (facet: Facet) => openFacets.includes(facet),
    toggleFacetOpen: (facet: Facet) => setOpenFacets((was) => toggled(was, facet)),
    /** The exercises All or Favourites holds, before the search and filters. */
    viewedCount: viewed.length,
    shownCount: shown.length,
    /** How many Fits my equipment hides only because their equipment isn't specified. */
    hiddenUnknown: fit?.hiddenUnknown ?? 0,
    groups,
    disclosure,
    isWhole: (key: string) => whole.has(key) || search.trim() !== "",
    showWhole: (key: string) => setWhole((was) => new Set([...was, key])),
    previewed: exercises?.find(({ id }) => id === previewed) ?? null,
    preview: setPreviewed,
    scrolledTo,
  };
}

export type LibraryView = ReturnType<typeof useLibraryView>;
