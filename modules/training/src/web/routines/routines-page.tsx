import { useQuery } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import { PageLoad, type PageQuery, useGroupDisclosure } from "@wellkin/core/web";
import { useState } from "react";
import { useParams } from "react-router";
import { availableEquipmentQuery } from "../equipment-query.ts";
import { FavouriteAnnouncer } from "../favourite-toggle.tsx";
import { favouritesQuery } from "../favourites-query.ts";
import { personalTagsQuery, withPersonalTags } from "../personal-tags-query.ts";
import { useListPlace } from "./list-place.ts";
import { useFacetDisclosure } from "./routine-filter-panel.tsx";
import { offeredBy, withOffered } from "./routine-filters.ts";
import { listed } from "./routine-listing.ts";
import { type MuscleSource, useMuscleChoosing } from "./routine-muscle-choosing.tsx";
import { inBodyOrder, NO_MUSCLES } from "./routine-muscle-filter.ts";
import { RoutineList } from "./routine-list.tsx";
import { RoutinePage } from "./routine-page.tsx";
import { routinesQuery, type TaggedRoutine } from "./routines-query.ts";
import { useRoutinesView } from "./routines-view.ts";
import { useOneColumn } from "./use-narrow-page.ts";

/**
 * The Routines tab at `/training/routines/:routine?`: the routines, or one of them on its own page
 * in the list's place, because its steps need the width. This stays mounted for both, so the list
 * comes back as the user left it: its search, muscles, filters and All, Yours or Favourites
 * (`useRoutinesView`), the groups they closed, and where they were in it.
 */
export function RoutinesPage() {
  const selected = useParams().routine;
  const asked = useRoutinesView();
  const groups = useGroupDisclosure(asked.search);
  const facets = useFacetDisclosure();
  const oneColumn = useOneColumn();
  // An address that tints a routine's muscles leads to them, wherever they are.
  const choosing = useMuscleChoosing({
    chosen: asked.filters,
    opened: oneColumn && selected === undefined && asked.musclesOf !== null,
  });
  // The sheet belongs to one visit to the list: any way to a routine, the browser's too, ends it.
  const [shown, setShown] = useState(selected);
  if (shown !== selected) {
    setShown(selected);
    if (selected !== undefined) choosing.setSheetOpen(false);
  }
  const client = useClient();
  const query = useQuery(routinesQuery(client));
  const marked = useQuery(favouritesQuery(client));
  const tagged = useQuery(personalTagsQuery(client));
  const equipment = useQuery(availableEquipmentQuery(client));
  const available = equipment.data?.available;
  const place = useListPlace(selected);
  // Only the filters on offer, wherever the view is read: one that isn't narrows nothing.
  const data = query.data &&
    marked.data &&
    tagged.data && {
      favourites: marked.data.routines,
      routines: withPersonalTags(
        listed(query.data.items, marked.data.routines),
        tagged.data.tags,
        "routines",
      ),
    };
  const offered = data && offeredBy(data.routines);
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
  const loads = [query, marked, tagged];
  const page: PageQuery<{ routines: TaggedRoutine[]; favourites: string[] }> = {
    ...(data
      ? { status: "success", data }
      : { status: loads.some(({ isError }) => isError) ? "error" : "pending" }),
    refetch: () => Promise.all(loads.map((load) => load.refetch())),
  };
  if (selected !== undefined) {
    return (
      <>
        <RoutinePage
          id={selected}
          view={view}
          routines={query.data?.items ?? []}
          arrived={place.arrived}
          onFindRoutines={place.startOver}
          onFindByMuscle={() => {
            place.startOver();
            choosing.setMode("work");
            choosing.setSheetOpen(oneColumn);
          }}
        />
        <FavouriteAnnouncer kind="routine" />
      </>
    );
  }
  return (
    <>
      <PageLoad query={page}>
        {({ routines, favourites }) => (
          <RoutineList
            routines={routines}
            favourites={favourites}
            view={view}
            groups={groups}
            facets={facets}
            choosing={choosing}
            source={source}
            place={place}
            equipment={equipment}
          />
        )}
      </PageLoad>
      <FavouriteAnnouncer kind="routine" />
    </>
  );
}
