import { useQueries } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import {
  ButtonLink,
  PageLoad,
  type PageQuery,
  TextLink,
  toast,
  useStartTaskHere,
  useText,
} from "@wellkin/core/web";
import { Plus } from "lucide-react";
import { useNavigate } from "react-router";
import { type Measurement, namedMembers } from "./display.ts";
import {
  MeasurementSetEmpty,
  MeasurementSetList,
  MeasurementSetPanel,
  MeasurementSetRow,
} from "./measurement-set-panel.tsx";
import { measurementsQuery } from "./measurements-query.ts";
import {
  editTrackingGroupPath,
  NEW_TRACKING_GROUP_PATH,
  trackingGroupMeasurementsPath,
} from "./paths.ts";
import {
  type TrackingGroup,
  trackingGroupsQuery,
  useTrackingGroupCommand,
} from "./tracking-groups-query.ts";
import { type BiometricsText, useBiometricsText } from "./biometrics-text.ts";

/** The page the section is on, which a task started from it returns to. */
const GROUPS = { key: "modules.biometrics.tabs.groups" } satisfies BiometricsText;

/**
 * The user's tracking groups, what they review together: view one's measurements, create one, or edit,
 * reorder and delete one from its ⋯ menu. Tracking groups organise review only; they never ask for readings.
 */
export function TrackingGroupsSection() {
  const say = useBiometricsText();
  const startHere = useStartTaskHere(GROUPS);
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
    <MeasurementSetPanel
      title={say({ key: "modules.biometrics.trackingGroups.title" })}
      purpose={say({ key: "modules.biometrics.trackingGroups.purpose" })}
      create={
        <ButtonLink to={NEW_TRACKING_GROUP_PATH} state={startHere} variant="secondary">
          <Plus aria-hidden className="size-5" />
          {say({ key: "modules.biometrics.trackingGroups.new" })}
        </ButtonLink>
      }
      intro={say({ key: "modules.biometrics.trackingGroups.intro" })}
    >
      <PageLoad query={page}>
        {({ groups, measurements }) =>
          groups.length === 0 ? (
            <MeasurementSetEmpty>
              {say({ key: "modules.biometrics.trackingGroups.empty" })}
            </MeasurementSetEmpty>
          ) : (
            <TrackingGroupList groups={groups} measurements={measurements} />
          )
        }
      </PageLoad>
    </MeasurementSetPanel>
  );
}

function TrackingGroupList({
  groups,
  measurements,
}: {
  groups: TrackingGroup[];
  measurements: Measurement[];
}) {
  const text = useText();
  const navigate = useNavigate();
  const say = useBiometricsText();
  const startHere = useStartTaskHere(GROUPS);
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
    <MeasurementSetList>
      {groups.map((group, index) => {
        const { name } = group;
        return (
          <MeasurementSetRow
            key={group.id}
            kind="trackingGroup"
            name={name}
            description={group.description}
            members={namedMembers(group.members, measurements, text)}
            renderPrimaryAction={(nameId) => (
              <TextLink
                to={trackingGroupMeasurementsPath(group.id)}
                chevron
                aria-describedby={nameId}
              >
                {say({ key: "modules.biometrics.trackingGroups.viewMeasurements" })}
              </TextLink>
            )}
            order={{ index, count: groups.length, onMove: move, busy }}
            onEdit={() => void navigate(editTrackingGroupPath(group.id), { state: startHere })}
            onDelete={() => remove.mutate({ id: group.id, expectedVersion: group.version })}
          />
        );
      })}
    </MeasurementSetList>
  );
}
