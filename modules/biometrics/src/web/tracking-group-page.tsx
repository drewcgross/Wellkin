import { useQueries } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import type { DescriptorOf } from "@wellkin/core";
import { PageLoad, type PageQuery, useText } from "@wellkin/core/web";
import { ArrowLeft } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router";
import type { BiometricsMessages } from "../../messages.ts";
import type { Measure } from "./display.ts";
import { measuresQuery } from "./measures-query.ts";
import { TrackingGroupEditor } from "./tracking-group-editor.tsx";
import { type TrackingGroup, trackingGroupsQuery } from "./tracking-groups-query.ts";

type BiometricsText = DescriptorOf<BiometricsMessages>;

/**
 * A new tracking group at `/biometrics/tracking-groups/new`, or one to edit at
 * `/biometrics/tracking-groups/:group/edit`. Saving returns to the tracking groups.
 */
export function TrackingGroupPage() {
  const text = useText();
  const say = (descriptor: BiometricsText) => text(descriptor);
  const groupId = useParams().group;
  const navigate = useNavigate();
  const client = useClient();
  const page = useQueries({
    queries: [trackingGroupsQuery(client), measuresQuery(client)],
    combine: ([groups, measures]): PageQuery<{
      groups: TrackingGroup[];
      measures: Measure[];
    }> => {
      const refetch = () => Promise.all([groups.refetch(), measures.refetch()]);
      if (groups.isSuccess && measures.isSuccess) {
        return {
          status: "success",
          data: { groups: groups.data.items, measures: measures.data.items },
          refetch,
        };
      }
      return { status: groups.isError || measures.isError ? "error" : "pending", refetch };
    },
  });

  return (
    <div className="flex flex-col gap-6">
      <Link to="/biometrics/tracking-groups" className="inline-flex min-h-11 items-center gap-1">
        <ArrowLeft aria-hidden className="size-5" />
        {say({ key: "modules.biometrics.trackingGroups.title" })}
      </Link>
      <PageLoad query={page}>
        {({ groups, measures }) => {
          const group = groups.find(({ id }) => id === groupId);
          if (groupId !== undefined && !group) {
            return <p>{say({ key: "modules.biometrics.trackingGroups.notFound" })}</p>;
          }
          return (
            <TrackingGroupEditor
              // Keyed so a different tracking group starts a fresh draft.
              key={group?.id ?? "new"}
              group={group}
              measures={measures}
              onSaved={() => void navigate("/biometrics/tracking-groups")}
            />
          );
        }}
      </PageLoad>
    </div>
  );
}
