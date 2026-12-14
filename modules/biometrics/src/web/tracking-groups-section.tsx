import { useQueries } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import { ButtonLink, PageLoad, type PageQuery, toast, useText } from "@wellkin/core/web";
import { Equal, Plus } from "lucide-react";
import { useNavigate } from "react-router";
import { type Measure, measureName } from "./display.ts";
import { GroupEmpty, GroupList, GroupPanel, GroupRow } from "./group-panel.tsx";
import { measuresQuery } from "./measures-query.ts";
import {
  editTrackingGroupPath,
  NEW_TRACKING_GROUP_PATH,
  trackingGroupMeasuresPath,
} from "./paths.ts";
import {
  type TrackingGroup,
  trackingGroupsQuery,
  useTrackingGroupCommand,
} from "./tracking-groups-query.ts";
import { type BiometricsText, useBiometricsText } from "./biometrics-text.ts";

/**
 * The user's tracking groups, what they review together: view one's measures, create one, or edit,
 * reorder and delete one from its ⋯ menu. Tracking groups organise review only; they never ask for readings.
 */
export function TrackingGroupsSection() {
  const say = useBiometricsText();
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
    <GroupPanel
      tone="review"
      icon={<Equal className="size-5" />}
      title={say({ key: "modules.biometrics.trackingGroups.title" })}
      purpose={say({ key: "modules.biometrics.trackingGroups.purpose" })}
      create={
        <ButtonLink to={NEW_TRACKING_GROUP_PATH} variant="secondary">
          <Plus aria-hidden className="size-5" />
          {say({ key: "modules.biometrics.trackingGroups.new" })}
        </ButtonLink>
      }
      intro={say({ key: "modules.biometrics.trackingGroups.intro" })}
    >
      <PageLoad query={page}>
        {({ groups, measures }) =>
          groups.length === 0 ? (
            <GroupEmpty>{say({ key: "modules.biometrics.trackingGroups.empty" })}</GroupEmpty>
          ) : (
            <TrackingGroupList groups={groups} measures={measures} />
          )
        }
      </PageLoad>
    </GroupPanel>
  );
}

function TrackingGroupList({ groups, measures }: { groups: TrackingGroup[]; measures: Measure[] }) {
  const text = useText();
  const navigate = useNavigate();
  const say = useBiometricsText();
  const reorder = useTrackingGroupCommand("modules.biometrics.reorderTrackingGroups");
  const remove = useTrackingGroupCommand("modules.biometrics.deleteTrackingGroup", () =>
    toast.success({ key: "modules.biometrics.trackingGroups.deleted" } satisfies BiometricsText),
  );
  const busy = reorder.isPending || remove.isPending;
  const move = (index: number, by: -1 | 1) => {
    const ids = groups.map(({ id }) => id);
    const [moved] = ids.splice(index, 1);
    if (moved === undefined) return;
    ids.splice(index + by, 0, moved);
    reorder.mutate({ ids });
  };

  return (
    <GroupList>
      {groups.map((group, index) => {
        const { name } = group;
        const members = group.members.flatMap((id) => {
          const measure = measures.find((known) => known.id === id);
          return measure ? [{ key: id, name: text(measureName(measure)) }] : [];
        });
        return (
          <GroupRow
            key={group.id}
            name={name}
            members={members}
            membersLabel={say({
              key: "modules.biometrics.trackingGroups.membersOf",
              values: { name },
            })}
            noMembers={say({ key: "modules.biometrics.trackingGroups.noMembers" })}
            action={
              <ButtonLink
                to={trackingGroupMeasuresPath(group.id)}
                variant="secondary"
                aria-label={say({
                  key: "modules.biometrics.trackingGroups.viewMeasuresNamed",
                  values: { name },
                })}
              >
                {say({ key: "modules.biometrics.trackingGroups.viewMeasures" })}
              </ButtonLink>
            }
            menuLabel={
              {
                key: "modules.biometrics.trackingGroups.actions",
                values: { name },
              } satisfies BiometricsText
            }
            items={[
              {
                label: { key: "modules.biometrics.trackingGroups.edit" } satisfies BiometricsText,
                onSelect: () => void navigate(editTrackingGroupPath(group.id)),
              },
              ...(busy || index === 0
                ? []
                : [
                    {
                      label: { key: "modules.biometrics.actions.moveUp" } satisfies BiometricsText,
                      onSelect: () => move(index, -1),
                    },
                  ]),
              ...(busy || index === groups.length - 1
                ? []
                : [
                    {
                      label: {
                        key: "modules.biometrics.actions.moveDown",
                      } satisfies BiometricsText,
                      onSelect: () => move(index, 1),
                    },
                  ]),
            ]}
            remove={{
              label: { key: "modules.biometrics.trackingGroups.delete" } satisfies BiometricsText,
              title: {
                key: "modules.biometrics.trackingGroups.deleteTitle",
                values: { name },
              } satisfies BiometricsText,
              description: {
                key: "modules.biometrics.trackingGroups.deleteDescription",
              } satisfies BiometricsText,
              onConfirm: () => remove.mutate({ id: group.id, expectedVersion: group.version }),
            }}
          />
        );
      })}
    </GroupList>
  );
}
