import { useQuery } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import { PageLoad, type PageQuery, useGroupDisclosure } from "@wellkin/core/web";
import { useParams } from "react-router";
import { availableEquipmentQuery } from "../equipment-query.ts";
import { useListPlace } from "./list-place.ts";
import { useFacetDisclosure } from "./routine-filter-panel.tsx";
import { listed } from "./routine-listing.ts";
import { RoutineList } from "./routine-list.tsx";
import { RoutinePage } from "./routine-page.tsx";
import { type RoutineSummary, routinesQuery } from "./routines-query.ts";
import { useRoutinesView } from "./routines-view.ts";

/**
 * The Routines tab at `/training/routines/:routine?`: the routines, or one of them on its own page
 * in the list's place, because its steps need the width. This stays mounted for both, so the list
 * comes back as the user left it: its search, filters and All or Yours (`useRoutinesView`), the
 * groups they closed, and where they were in it.
 */
export function RoutinesPage() {
  const selected = useParams().routine;
  const view = useRoutinesView();
  const groups = useGroupDisclosure(view.search);
  const facets = useFacetDisclosure();
  const client = useClient();
  const query = useQuery(routinesQuery(client));
  const equipment = useQuery(availableEquipmentQuery(client));
  const place = useListPlace(selected);
  if (selected !== undefined) {
    return (
      <RoutinePage
        id={selected}
        view={view}
        routines={query.data?.items ?? []}
        arrived={place.arrived}
        onFindRoutines={place.startOver}
      />
    );
  }
  // The list waits for the user's equipment only to filter by it, so it never shows what doesn't fit.
  const waitsFor = view.filters.fits && !equipment.isSuccess ? equipment : undefined;
  const page: PageQuery<{ items: RoutineSummary[] }> =
    query.isSuccess && waitsFor === undefined
      ? query
      : {
          status: query.isError || waitsFor?.isError ? "error" : "pending",
          refetch: () => Promise.all([query.refetch(), equipment.refetch()]),
        };
  return (
    <PageLoad query={page}>
      {({ items }) => (
        <RoutineList
          routines={listed(items)}
          view={view}
          groups={groups}
          facets={facets}
          place={place}
          available={equipment.data?.available}
        />
      )}
    </PageLoad>
  );
}
