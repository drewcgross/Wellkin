import { useQueries } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import { PageLoad, type PageQuery, TextLink, useLeaveTask, useTaskOrigin } from "@wellkin/core/web";
import { useParams } from "react-router";
import { TRACKING_GROUPS_PATH } from "./paths.ts";
import type { Measurement } from "./display.ts";
import { measurementsQuery } from "./measurements-query.ts";
import { TrackingGroupEditor } from "./tracking-group-editor.tsx";
import { type TrackingGroup, trackingGroupsQuery } from "./tracking-groups-query.ts";
import { type BiometricsText, useBiometricsText } from "./biometrics-text.ts";

/** Where a tracking group's editor returns when opened from its address alone. */
const GROUPS = {
  to: TRACKING_GROUPS_PATH,
  label: { key: "modules.biometrics.tabs.groups" } satisfies BiometricsText,
};

/**
 * A new tracking group at `/biometrics/tracking-groups/new`, or one to edit at
 * `/biometrics/tracking-groups/:group/edit`, a focused task. Cancel returns to where it was
 * started, and so does saving an edit; a new group shows among the others on Groups.
 */
export function TrackingGroupPage() {
  const say = useBiometricsText();
  const groupId = useParams().group;
  const leave = useLeaveTask();
  const back = useTaskOrigin(GROUPS);
  const client = useClient();
  const page = useQueries({
    queries: [trackingGroupsQuery(client), measurementsQuery(client)],
    combine: ([groups, measurements]): PageQuery<{
      groups: TrackingGroup[];
      measurements: Measurement[];
    }> => {
      const refetch = () => Promise.all([groups.refetch(), measurements.refetch()]);
      if (groups.isSuccess && measurements.isSuccess) {
        return {
          status: "success",
          data: { groups: groups.data.items, measurements: measurements.data.items },
          refetch,
        };
      }
      return { status: groups.isError || measurements.isError ? "error" : "pending", refetch };
    },
  });

  return (
    <PageLoad query={page}>
      {({ groups, measurements }) => {
        const group = groups.find(({ id }) => id === groupId);
        if (groupId !== undefined && !group) {
          return (
            <div className="flex flex-col items-start gap-2">
              <p>{say({ key: "modules.biometrics.trackingGroups.notFound" })}</p>
              <TextLink to={TRACKING_GROUPS_PATH}>
                {say({ key: "modules.biometrics.trackingGroups.title" })}
              </TextLink>
            </div>
          );
        }
        return (
          <TrackingGroupEditor
            // Keyed so a different tracking group starts a fresh draft.
            key={group?.id ?? "new"}
            group={group}
            measurements={measurements}
            back={back}
            onSaved={() => leave(group ? back : GROUPS)}
          />
        );
      }}
    </PageLoad>
  );
}
