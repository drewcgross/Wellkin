import { useQuery } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import { PageLoad, useGroupDisclosure } from "@wellkin/core/web";
import { useParams } from "react-router";
import { useListPlace } from "./list-place.ts";
import { listed } from "./routine-listing.ts";
import { RoutineList } from "./routine-list.tsx";
import { RoutinePage } from "./routine-page.tsx";
import { routinesQuery } from "./routines-query.ts";
import { useRoutinesView } from "./routines-view.ts";

/**
 * The Routines tab at `/training/routines/:routine?`: the routines, or one of them on its own page
 * in the list's place, because its steps need the width. This stays mounted for both, so the list
 * comes back as the user left it: its search and All or Yours (`useRoutinesView`), the groups they
 * closed, and where they were in it.
 */
export function RoutinesPage() {
  const selected = useParams().routine;
  const view = useRoutinesView();
  const groups = useGroupDisclosure(view.search);
  const query = useQuery(routinesQuery(useClient()));
  const place = useListPlace(selected);
  if (selected !== undefined) {
    return (
      <RoutinePage
        id={selected}
        view={view}
        routines={query.data?.items ?? []}
        arrived={place.arrived}
      />
    );
  }
  return (
    <PageLoad query={query}>
      {({ items }) => (
        <RoutineList routines={listed(items)} view={view} groups={groups} place={place} />
      )}
    </PageLoad>
  );
}
