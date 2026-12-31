import { useQuery } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import { PageLoad, useGroupDisclosure } from "@wellkin/core/web";
import { useParams } from "react-router";
import { availableEquipmentQuery } from "../equipment-query.ts";
import { useListPlace } from "./list-place.ts";
import { useFacetDisclosure } from "./routine-filter-panel.tsx";
import { activitiesOf, withOffered } from "./routine-filters.ts";
import { listed } from "./routine-listing.ts";
import { RoutineList } from "./routine-list.tsx";
import { RoutinePage } from "./routine-page.tsx";
import { routinesQuery } from "./routines-query.ts";
import { useRoutinesView } from "./routines-view.ts";

/**
 * The Routines tab at `/training/routines/:routine?`: the routines, or one of them on its own page
 * in the list's place, because its steps need the width. This stays mounted for both, so the list
 * comes back as the user left it: its search, filters and All or Yours (`useRoutinesView`), the
 * groups they closed, and where they were in it.
 */
export function RoutinesPage() {
  const selected = useParams().routine;
  const asked = useRoutinesView();
  const groups = useGroupDisclosure(asked.search);
  const facets = useFacetDisclosure();
  const client = useClient();
  const query = useQuery(routinesQuery(client));
  const equipment = useQuery(availableEquipmentQuery(client));
  const available = equipment.data?.available;
  const place = useListPlace(selected);
  // Only the filters on offer, wherever the view is read: one that isn't narrows nothing.
  const activities = query.data && activitiesOf(listed(query.data.items));
  const view = { ...asked, filters: withOffered(asked.filters, { activities, available }) };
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
  return (
    <PageLoad query={query}>
      {({ items }) => (
        <RoutineList
          routines={listed(items)}
          view={view}
          groups={groups}
          facets={facets}
          place={place}
          equipment={equipment}
        />
      )}
    </PageLoad>
  );
}
