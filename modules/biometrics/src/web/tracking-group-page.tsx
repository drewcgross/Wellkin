import { useQueries } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import { PageLoad, type PageQuery } from "@wellkin/core/web";
import { ArrowLeft } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router";
import { TRACKING_GROUPS_PATH } from "./paths.ts";
import type { Measurement } from "./display.ts";
import { measurementsQuery } from "./measurements-query.ts";
import { TrackingGroupEditor } from "./tracking-group-editor.tsx";
import { type TrackingGroup, trackingGroupsQuery } from "./tracking-groups-query.ts";
import { useBiometricsText } from "./biometrics-text.ts";

/**
 * A new tracking group at `/biometrics/tracking-groups/new`, or one to edit at
 * `/biometrics/tracking-groups/:group/edit`. Saving returns to the tracking groups.
 */
export function TrackingGroupPage() {
  const say = useBiometricsText();
  const groupId = useParams().group;
  const navigate = useNavigate();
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
    <div className="flex flex-col gap-6">
      <Link to={TRACKING_GROUPS_PATH} className="inline-flex min-h-11 items-center gap-1">
        <ArrowLeft aria-hidden className="size-5" />
        {say({ key: "modules.biometrics.trackingGroups.title" })}
      </Link>
      <PageLoad query={page}>
        {({ groups, measurements }) => {
          const group = groups.find(({ id }) => id === groupId);
          if (groupId !== undefined && !group) {
            return <p>{say({ key: "modules.biometrics.trackingGroups.notFound" })}</p>;
          }
          return (
            <TrackingGroupEditor
              // Keyed so a different tracking group starts a fresh draft.
              key={group?.id ?? "new"}
              group={group}
              measurements={measurements}
              onSaved={() => void navigate(TRACKING_GROUPS_PATH)}
            />
          );
        }}
      </PageLoad>
    </div>
  );
}
