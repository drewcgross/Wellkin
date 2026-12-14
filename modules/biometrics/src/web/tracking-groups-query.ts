import { queryOptions } from "@tanstack/react-query";
import { type Capabilities, valueOf, type WellkinClient } from "@wellkin/client";
import { MAX_TRACKING_GROUPS } from "../limits.ts";
import { useSetCommand } from "./set-command.ts";

export type TrackingGroup =
  Capabilities["modules.biometrics.listTrackingGroups"]["output"]["items"][number];

export const TRACKING_GROUPS_KEY = "modules.biometrics.listTrackingGroups";

export const trackingGroupsQuery = (client: WellkinClient) =>
  queryOptions({
    queryKey: [TRACKING_GROUPS_KEY],
    queryFn: ({ signal }) => valueOf(client.invoke(TRACKING_GROUPS_KEY, {}, { signal })),
  });

type TrackingGroupCommand =
  | "modules.biometrics.createTrackingGroup"
  | "modules.biometrics.editTrackingGroup"
  | "modules.biometrics.reorderTrackingGroups"
  | "modules.biometrics.deleteTrackingGroup";

/** A tracking-group command that refreshes the tracking groups once it settles; see `useSetCommand`. */
export const useTrackingGroupCommand = <C extends TrackingGroupCommand>(
  command: C,
  onDone?: (value: Capabilities[C]["output"]) => void,
) =>
  useSetCommand(
    {
      listKey: TRACKING_GROUPS_KEY,
      limitReached: {
        key: "modules.biometrics.trackingGroups.tooMany",
        values: { limit: String(MAX_TRACKING_GROUPS) },
      },
    },
    command,
    onDone,
  );
