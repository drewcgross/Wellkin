import { useMutation, useQueryClient } from "@tanstack/react-query";
import { type Capabilities, FailedResult, useClient, valueOf } from "@wellkin/client";
import { ErrorCode, newEntityId } from "@wellkin/core";
import { Button, toast, useClock } from "@wellkin/core/web";
import { Copy } from "lucide-react";
import { useEffect, useRef } from "react";
import { ROUTINE_NAME_MAX } from "../../routine/routine-document.ts";
import { type TrainingText, useTrainingText } from "../training-text.ts";
import { type Routine, ROUTINES_KEY, routineQuery } from "./routines-query.ts";

/** "{name} (copy)", with `name` cut short where the whole would be too long for a name. */
function copyNameOf(name: string, say: ReturnType<typeof useTrainingText>): string {
  const named = (cut: string) =>
    say({ key: "modules.training.routines.copyName", values: { name: cut } });
  const room = ROUTINE_NAME_MAX - named("").length;
  if (name.length <= room) return named(name);
  let cut = "";
  // By character as read, so none is left in half.
  for (const { segment } of new Intl.Segmenter().segment(name)) {
    if (cut.length + segment.length > room) break;
    cut += segment;
  }
  return named(cut.trimEnd());
}

/**
 * Makes a copy of `routine` that is the user's own. Trying again resends the same copy's id, so a
 * copy that was made though its reply was lost isn't made twice.
 */
export function MakeCopy({
  routine,
  onCopied,
  onFocusLeft,
}: {
  routine: Routine;
  onCopied: (copy: Routine) => void;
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
  const copy = useMutation({
    mutationFn: (input: Capabilities["modules.training.copyRoutine"]["input"]) =>
      valueOf(client.invoke("modules.training.copyRoutine", input)),
    onSuccess: (made) => {
      queryClient.setQueryData(routineQuery(client, made.id).queryKey, made);
      void queryClient.invalidateQueries({ queryKey: ROUTINES_KEY });
      if (isOpen.current) onCopied(made);
      else toast.success({ key: "modules.training.routines.copied" } satisfies TrainingText);
    },
    onError: (error, input) => {
      // Trying again can't help: a routine is never deleted.
      if (error instanceof FailedResult && error.failure.code === ErrorCode.RuleViolation) {
        toast.error({ key: "modules.training.routines.copyTooMany" } satisfies TrainingText);
        return;
      }
      toast.error({ key: "modules.training.routines.copyFailed" } satisfies TrainingText, {
        action: {
          kind: "retry",
          run: () => {
            onFocusLeft();
            copy.mutate(input);
          },
        },
      });
    },
  });
  return (
    <Button
      variant="secondary"
      aria-disabled={copy.isPending}
      className="aria-disabled:bg-disabled aria-disabled:border-disabled aria-disabled:text-text-muted aria-disabled:hover:not-disabled:bg-disabled aria-disabled:cursor-not-allowed"
      onClick={() => {
        if (copy.isPending) return;
        copy.mutate({
          id: newEntityId(clock),
          source: routine.id,
          name: copyNameOf(routine.name, say),
        });
      }}
    >
      <Copy aria-hidden className="size-5" />
      {say({
        key: copy.isPending ? "modules.training.routines.copying" : "modules.training.copy",
      })}
    </Button>
  );
}
