import { useQuery } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import { PageLoad, type PageQuery, useGroupDisclosure } from "@wellkin/core/web";
import { useRef, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { FavouriteAnnouncer } from "../favourite-toggle.tsx";
import { withPersonalTags } from "../personal-tags-query.ts";
import { GroupPage } from "./group-page.tsx";
import { useListPlace } from "./list-place.ts";
import type { Made } from "./make-copy.tsx";
import { useFacetDisclosure } from "./routine-filter-panel.tsx";
import { type Offered, offeredBy, withOffered } from "./routine-filters.ts";
import { findRoutines, listed, withCopy } from "./routine-listing.ts";
import { type MuscleSource, useMuscleChoosing } from "./routine-muscle-choosing.tsx";
import { inBodyOrder, NO_MUSCLES } from "./routine-muscle-filter.ts";
import { RoutineList } from "./routine-list.tsx";
import { RoutinePage } from "./routine-page.tsx";
import { useRoutineScope } from "./routine-scope.tsx";
import {
  type RoutineGroupItem,
  routineGroupsQuery,
  routinesQuery,
  systemRoutinesQuery,
  type TaggedRoutine,
} from "./routines-query.ts";
import { useRoutinesView } from "./routines-view.ts";
import { useOneColumn } from "./use-narrow-page.ts";
import { useOwnMarks } from "./use-own-marks.ts";

const NO_GROUPS: RoutineGroupItem[] = [];

/**
 * The Routines tab at `/training/routines/:routine?`: the routines, or one of them on its own page
 * in the list's place, because its steps need the width, or a group of Wellkin's (`?group=`). This
 * stays mounted for all, so the list comes back as the user left it: its search, muscles, filters and All, Yours or Favourites
 * (`useRoutinesView`), the groups they closed, and where they were in it. In the Training catalogue
 * it is Wellkin's routines, and nothing the user has put on them.
 */
export function RoutinesPage() {
  const { system } = useRoutineScope();
  const selected = useParams().routine;
  const asked = useRoutinesView();
  // Wellkin's routines are administered one by one here, in no group.
  const group = system || selected !== undefined ? null : asked.group;
  const open = selected ?? group;
  const groups = useGroupDisclosure(asked.search);
  const facets = useFacetDisclosure();
  const oneColumn = useOneColumn();
  // An address that tints a routine's muscles leads to them, wherever they are.
  const choosing = useMuscleChoosing({
    chosen: asked.filters,
    opened: oneColumn && open === null && asked.musclesOf !== null,
  });
  // The copy the user has just made, until they leave it or dismiss what its page says of it.
  const [copied, setCopied] = useState<Made>();
  // The sheet belongs to one visit to the list: any way to a page, the browser's too, ends it.
  const [shown, setShown] = useState(open);
  if (shown !== open) {
    setShown(open);
    if (open !== null) choosing.setSheetOpen(false);
    if (selected !== copied?.copy.id) setCopied(undefined);
  }
  // A toast outlives the page it came from, so what takes its focus is found when it is pressed.
  const heading = useRef<HTMLHeadingElement>(null);
  const count = useRef<HTMLDivElement>(null);
  const takeFocus = () => {
    if (heading.current) heading.current.focus({ preventScroll: true });
    else count.current?.focus();
  };
  const navigate = useNavigate();
  const client = useClient();
  const own = useQuery({ ...routinesQuery(client), enabled: !system });
  const administered = useQuery({ ...systemRoutinesQuery(client), enabled: system });
  const query = system ? administered : own;
  const { favourites: marked, tags, equipment, loads: markLoads } = useOwnMarks();
  const available = equipment.data?.available;
  const place = useListPlace(open ?? undefined);
  // A group's page lists routines too, and keeps the user's place in them apart.
  const groupPlace = useListPlace(selected);
  const together = useQuery({ ...routineGroupsQuery(client), enabled: !system });
  // Only the filters on offer, wherever the view is read: one that isn't narrows nothing.
  const favourites = marked?.routines;
  const listable = (showRetired: boolean) =>
    query.data &&
    favourites &&
    tags &&
    withPersonalTags(
      listed(query.data.items, { favourites, showRetired, isAdministered: system }),
      tags,
      "routine",
    );
  const routines = listable(true);
  // Nothing is offered for the sake of a routine All, Yours or Favourites doesn't show here.
  const { show } = asked;
  const { showRetired } = asked.filters;
  const current = listable(showRetired);
  const offered =
    current &&
    favourites &&
    offeredBy(
      findRoutines(current, { search: "", show, favourites, showRetired, isAdministered: system }),
    );
  const routineGroups = system ? NO_GROUPS : together.data?.items;
  const data = routines &&
    favourites &&
    offered &&
    routineGroups && { routines, favourites, offered, together: routineGroups };
  const view = { ...asked, filters: withOffered(asked.filters, offered, available) };
  const from = query.data?.items.find(({ id }) => id === view.musclesOf);
  const primary = from?.muscles.primary.map(({ id }) => id) ?? [];
  const source: MuscleSource | undefined =
    from === undefined || primary.length === 0
      ? undefined
      : {
          routine: from,
          primary,
          link: view.linkTo(from.id, []),
          onChoose: (mode) =>
            view.leaveMusclesOf((was) => ({ ...was, ...NO_MUSCLES, [mode]: inBodyOrder(primary) })),
          onStop: () => view.leaveMusclesOf(),
        };
  const loads = [query, ...markLoads, ...(system ? [] : [together])];
  const page: PageQuery<{
    routines: TaggedRoutine[];
    favourites: string[];
    offered: Offered;
    together: RoutineGroupItem[];
  }> = {
    ...(data
      ? { status: "success", data }
      : { status: loads.some(({ isError }) => isError) ? "error" : "pending" }),
    refetch: () => Promise.all(loads.map((load) => load.refetch())),
  };
  if (selected !== undefined) {
    const openCopy = (made: Made) => {
      const { copy } = made;
      // A copy is no favourite and has no tags, so results chosen by either don't hold it.
      const isAmong = view.show !== "favourites" && view.filters.tag.length === 0;
      // Those of a group are its own routines, which a copy never joins.
      const opened = view.group === null ? view.results : [];
      const results = isAmong
        ? withCopy(opened, { source: selected, copy }, query.data?.items ?? [])
        : opened;
      setCopied(made);
      const link = view.linkTo(copy.id, results);
      void navigate(link.to, { state: link.state });
    };
    return (
      <>
        <RoutinePage
          id={selected}
          view={view}
          routines={query.data?.items ?? []}
          groups={together}
          onOpenGroup={groupPlace.startOver}
          arrived={groupPlace.arrived}
          newCopy={copied !== undefined && selected === copied.copy.id ? copied : null}
          onCopied={openCopy}
          onCopySeen={() => setCopied(undefined)}
          heading={heading}
          onFocusLeft={takeFocus}
          onFindRoutines={place.startOver}
          onFindByMuscle={() => {
            place.startOver();
            choosing.setMode("work");
            choosing.setSheetOpen(oneColumn);
          }}
        />
        {!system && <FavouriteAnnouncer kind="routine" />}
      </>
    );
  }
  if (group !== null) {
    return (
      <>
        <GroupPage
          id={group}
          query={together}
          view={view}
          place={groupPlace}
          available={available}
          heading={heading}
        />
        <FavouriteAnnouncer kind="routine" />
      </>
    );
  }
  return (
    <>
      <PageLoad query={page}>
        {(loaded) => (
          <RoutineList
            {...loaded}
            equipment={equipment}
            onOpenGroup={groupPlace.startOver}
            look={{ view, groups, facets, choosing, source, place, count }}
          />
        )}
      </PageLoad>
      {!system && <FavouriteAnnouncer kind="routine" />}
    </>
  );
}
