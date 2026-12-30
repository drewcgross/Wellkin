import { useMutation, useQueryClient } from "@tanstack/react-query";
import { type Capabilities, FailedResult, useClient } from "@wellkin/client";
import { type DescriptorOf, ErrorCode } from "@wellkin/core";
import { errorToastText, toast } from "@wellkin/core/web";
import type { BiometricsMessages } from "../../messages.ts";
import type { Measurement } from "./display.ts";
import { limitReached } from "./limit-reached.ts";

/** The members `measurements` still holds, in order, as measurement ids: the rest the user cannot use. */
export const knownMembers = (
  members: readonly string[],
  measurements: readonly Measurement[],
): Measurement["id"][] =>
  members.flatMap((member) => measurements.filter(({ id }) => id === member).map(({ id }) => id));

/** The same members in the same order: a reorder is a change. */
export const sameMembers = (one: readonly string[], other: readonly string[]) =>
  one.length === other.length && one.every((member, index) => member === other[index]);

/** The check-ins or the tracking groups: the list a command refreshes, and what says it is full. */
export interface SetCommands {
  listKey: string;
  /** Shown when a create fails because the user already keeps as many as they may. */
  limitReached: DescriptorOf<BiometricsMessages>;
}

/**
 * A check-in or tracking-group command that refreshes the list under `listKey` once it settles.
 * A failure shows a toast: a full list (a create past the limit) says so, with nothing to retry;
 * a conflict (changed elsewhere since listed) offers Reload; anything else Retry with the same
 * input.
 */
export function useSetCommand<C extends keyof Capabilities>(
  { listKey, limitReached: limitText }: SetCommands,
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
      if (error instanceof FailedResult && limitReached(error.failure)) {
        toast.error(limitText);
        return;
      }
      const code: ErrorCode =
        error instanceof FailedResult ? error.failure.code : ErrorCode.Internal;
      toast.error(
        errorToastText(code),
        code === ErrorCode.Conflict
          ? { action: { kind: "reload", run: () => void refresh() } }
          : { action: { kind: "retry", run: () => mutation.mutate(input) } },
      );
    },
  });
  return mutation;
}
