import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  type Capabilities,
  FailedResult,
  useClient,
  valueOf,
  type WellkinClient,
} from "@wellkin/client";
import { ErrorCode, type RenderText } from "@wellkin/core";
import { errorToastText, toast } from "@wellkin/core/web";
import type { Measure } from "./display.ts";

export type CheckIn = Capabilities["modules.biometrics.listCheckIns"]["output"]["items"][number];

export const CHECK_INS_KEY = "modules.biometrics.listCheckIns";

export const checkInsQuery = (client: WellkinClient) =>
  queryOptions({
    queryKey: [CHECK_INS_KEY],
    queryFn: ({ signal }) => valueOf(client.invoke(CHECK_INS_KEY, {}, { signal })),
  });

/** A check-in's name: the user's own, or a provided check-in's in the user's language. */
export const checkInName = (checkIn: CheckIn, text: RenderText): string =>
  checkIn.name ?? (checkIn.nameKey === null ? "" : text({ key: checkIn.nameKey }));

/** The check-in's members the user can still record, in order, as measure ids. */
export const knownMembers = (checkIn: CheckIn, measures: readonly Measure[]): Measure["id"][] =>
  checkIn.members.flatMap((member) =>
    measures.filter(({ id }) => id === member).map(({ id }) => id),
  );

type CheckInCommand =
  | "modules.biometrics.createCheckIn"
  | "modules.biometrics.editCheckIn"
  | "modules.biometrics.reorderCheckIns"
  | "modules.biometrics.deleteCheckIn";

/**
 * A check-in command that refreshes the check-ins once it settles. A failure shows a toast: a
 * conflict (changed elsewhere since listed) offers Reload, anything else Retry with the same input.
 */
export function useCheckInCommand<C extends CheckInCommand>(
  command: C,
  onDone?: (value: Capabilities[C]["output"]) => void,
) {
  const client = useClient();
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries({ queryKey: [CHECK_INS_KEY] });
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
