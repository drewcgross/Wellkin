import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  type Capabilities,
  FailedResult,
  useClient,
  valueOf,
  type WellkinClient,
} from "@wellkin/client";
import { ErrorCode } from "@wellkin/core";
import { errorToastText, toast } from "@wellkin/core/web";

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

/**
 * A tracking-group command that refreshes the groups once it settles. A failure shows a toast: a
 * conflict (changed elsewhere since listed) offers Reload, anything else Retry with the same input.
 */
export function useTrackingGroupCommand<C extends TrackingGroupCommand>(
  command: C,
  onDone?: (value: Capabilities[C]["output"]) => void,
) {
  const client = useClient();
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries({ queryKey: [TRACKING_GROUPS_KEY] });
  const mutation = useMutation({
    mutationFn: async (input: Capabilities[C]["input"]) => {
      const result = await client.invoke(command, input);
      if (!result.ok) throw new FailedResult(result.error);
      return result.value;
    },
    onSuccess: async (value) => {
      await refresh();
      onDone?.(value);
    },
    onError: (error, input) => {
      const code: ErrorCode =
        error instanceof FailedResult ? error.failure.code : ErrorCode.Internal;
      toast.error(
        errorToastText(code),
        code === ErrorCode.Conflict
          ? { onReload: () => void refresh() }
          : { onRetry: () => mutation.mutate(input) },
      );
    },
  });
  return mutation;
}
