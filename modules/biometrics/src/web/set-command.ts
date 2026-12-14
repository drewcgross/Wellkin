import { useMutation, useQueryClient } from "@tanstack/react-query";
import { type Capabilities, FailedResult, useClient } from "@wellkin/client";
import { ErrorCode } from "@wellkin/core";
import { errorToastText, toast } from "@wellkin/core/web";
import type { Measure } from "./display.ts";

/** The members `measures` still holds, in order, as measure ids: the rest the user cannot use. */
export const knownMembers = (
  members: readonly string[],
  measures: readonly Measure[],
): Measure["id"][] =>
  members.flatMap((member) => measures.filter(({ id }) => id === member).map(({ id }) => id));

/**
 * A check-in or tracking-group command that refreshes the list under `listKey` once it settles.
 * A failure shows a toast: a conflict (changed elsewhere since listed) offers Reload, anything
 * else Retry with the same input.
 */
export function useSetCommand<C extends keyof Capabilities>(
  listKey: string,
  command: C,
  onDone?: (value: Capabilities[C]["output"]) => void,
) {
  const client = useClient();
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries({ queryKey: [listKey] });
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
