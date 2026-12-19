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

export type OverviewSource = Capabilities["modules.biometrics.getOverviewSource"]["output"];

const OVERVIEW_SOURCE_KEY = ["modules.biometrics.getOverviewSource"];

/** Where Overview's measurement cards come from: a tracking group's id, or null for Recently recorded. */
export const overviewSourceQuery = (client: WellkinClient) =>
  queryOptions({
    queryKey: OVERVIEW_SOURCE_KEY,
    queryFn: ({ signal }) =>
      valueOf(client.invoke("modules.biometrics.getOverviewSource", {}, { signal })),
  });

/**
 * Chooses Overview's source. The cards follow at once; a failure puts the earlier choice back and
 * says so, offering Retry.
 */
export function useSetOverviewSource() {
  const client = useClient();
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: async (source: OverviewSource) => {
      const result = await client.invoke("modules.biometrics.setOverviewSource", source);
      if (!result.ok) throw new FailedResult(result.error);
      return result.value;
    },
    onMutate: async (source) => {
      await queryClient.cancelQueries({ queryKey: OVERVIEW_SOURCE_KEY });
      const earlier = queryClient.getQueryData<OverviewSource>(OVERVIEW_SOURCE_KEY);
      queryClient.setQueryData(OVERVIEW_SOURCE_KEY, source);
      return { earlier };
    },
    onError: (error, source, context) => {
      queryClient.setQueryData(OVERVIEW_SOURCE_KEY, context?.earlier);
      const code = error instanceof FailedResult ? error.failure.code : ErrorCode.Internal;
      toast.error(errorToastText(code), { onRetry: () => mutation.mutate(source) });
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: OVERVIEW_SOURCE_KEY }),
  });
  return mutation;
}
