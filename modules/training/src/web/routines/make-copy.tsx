import { useIsMutating, useMutation, useQueryClient } from "@tanstack/react-query";
import { type Capabilities, FailedResult, useClient, valueOf } from "@wellkin/client";
import { ErrorCode, newEntityId } from "@wellkin/core";
import { Button, toast, useClock } from "@wellkin/core/web";
import { Copy } from "lucide-react";
import { useEffect, useRef } from "react";
import { type TrainingText, useTrainingText } from "../training-text.ts";
import { copyNameOf } from "./copy-name.ts";
import { type Routine, ROUTINES_KEY, routineQuery } from "./routines-query.ts";

type CopyInput = Capabilities["modules.training.copyRoutine"]["input"];
/** A copy the user has. */
export interface Made {
  copy: Routine;
  /** Made by an earlier try, before it or its source changed. */
  isEarlier: boolean;
}

/** What is said of a copy, on its page or, when the user has gone elsewhere, in a message. */
export const copiedText = (isEarlier: boolean): TrainingText => ({
  key: isEarlier ? "modules.training.routines.copiedEarlier" : "modules.training.routines.copied",
});

const isFailure = (error: unknown, code: ErrorCode) =>
  error instanceof FailedResult && error.failure.code === code;

/**
 * Makes a copy of `routine` that is the user's own, one for each time it is meant: until a try
 * succeeds, every other, here or after coming back, asks for the same copy by its id. So a copy
 * that was made though its reply was lost isn't made twice.
 */
export function MakeCopy({
  routine,
  onCopied,
  onFocusLeft,
}: {
  routine: Routine;
  onCopied: (made: Made) => void;
  onFocusLeft: () => void;
}) {
  const say = useTrainingText();
  const client = useClient();
  const clock = useClock();
  const queryClient = useQueryClient();
  const isOpen = useRef(false);
  useEffect(() => {
    isOpen.current = true;
    return () => {
      isOpen.current = false;
    };
  }, []);
  const subject = `routine-copy-${routine.id}`;
  const mutationKey = [subject];
  const tries = queryClient.getMutationCache();
  const failedTry = () =>
    tries.find<Made, Error, CopyInput>({ mutationKey, status: "error" })?.state.variables;
  /** The copy with the id `input` gives: made now, or by an earlier try. */
  const makeOnce = async (input: CopyInput): Promise<Made> => {
    try {
      const made = await valueOf(client.invoke("modules.training.copyRoutine", input));
      return { copy: made, isEarlier: false };
    } catch (error) {
      // The id is taken by a copy that no longer matches: an earlier try made it after all.
      if (!isFailure(error, ErrorCode.Conflict)) throw error;
      const { id } = input;
      const made = await valueOf(client.invoke("modules.training.getRoutine", { id }));
      return { copy: made, isEarlier: true };
    }
  };
  const copy = useMutation({
    mutationKey,
    // A failed try is remembered for as long as the app is open.
    gcTime: Infinity,
    mutationFn: async (input: CopyInput) => {
      const made = await makeOnce(input);
      // An earlier try's, found and retired since: done with, so another is meant.
      return made.copy.retiredAt === null ? made : makeOnce({ ...input, id: newEntityId(clock) });
    },
    onSuccess: ({ copy: made, isEarlier }) => {
      for (const failed of tries.findAll({ mutationKey, status: "error" })) tries.remove(failed);
      queryClient.setQueryData(routineQuery(client, made.id).queryKey, made);
      void queryClient.invalidateQueries({ queryKey: ROUTINES_KEY });
      if (isOpen.current) onCopied({ copy: made, isEarlier });
      else toast.success(copiedText(isEarlier));
    },
    onError: (error, input) => {
      // Trying again can't help: a routine is never deleted.
      if (isFailure(error, ErrorCode.RuleViolation)) {
        toast.error({ key: "modules.training.routines.copyTooMany" } satisfies TrainingText, {
          about: subject,
        });
        return;
      }
      toast.error({ key: "modules.training.routines.copyFailed" } satisfies TrainingText, {
        about: subject,
        action: {
          kind: "retry",
          run: () => {
            onFocusLeft();
            start(input);
          },
        },
      });
    },
  });
  const start = (input: CopyInput) => {
    if (queryClient.isMutating({ mutationKey }) > 0) return;
    toast.dismiss(subject);
    copy.mutate(input);
  };
  const isPending = useIsMutating({ mutationKey }) > 0;
  return (
    <Button
      variant="secondary"
      aria-disabled={isPending}
      className="aria-disabled:bg-disabled aria-disabled:border-disabled aria-disabled:text-text-muted aria-disabled:hover:not-disabled:bg-disabled aria-disabled:cursor-not-allowed"
      onClick={() => {
        start({
          id: failedTry()?.id ?? newEntityId(clock),
          source: routine.id,
          name: copyNameOf(routine.name, (name) =>
            say({ key: "modules.training.routines.copyName", values: { name } }),
          ),
        });
      }}
    >
      <Copy aria-hidden className="size-5" />
      {say({
        key: isPending ? "modules.training.routines.copying" : "modules.training.copy",
      })}
    </Button>
  );
}
