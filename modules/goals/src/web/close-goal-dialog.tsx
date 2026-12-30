import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import { type DescriptorOf, ErrorCode } from "@wellkin/core";
import { ConfirmDialog, errorToastText, toast, useText } from "@wellkin/core/web";
import { type RefObject, useId, useState } from "react";
import type { GoalsMessages } from "../../messages.ts";
import type { Goal } from "./display.ts";
import { closeGoal, failureCode, isStaleGoal, noteTooLong } from "./goal-change.ts";
import { invalidateGoals } from "./goals-query.ts";

type GoalsText = DescriptorOf<GoalsMessages>;

export interface CloseGoalDialogProps {
  goal: Pick<Goal, "id" | "version">;
  /** Opened by the caller, such as from the goal's ⋯ menu. */
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Gets focus back when the dialog closes: what opened it. */
  returnFocusTo: RefObject<HTMLElement | null>;
}

/**
 * Closing a goal (spec #21 story 72): a confirm that warns a closed goal can't be reopened, with
 * an optional note of up to 500 characters, sent against the version shown. A goal changed or
 * closed since offers a reload; any other failure a retry.
 */
export function CloseGoalDialog({ goal, open, onOpenChange, returnFocusTo }: CloseGoalDialogProps) {
  const text = useText();
  const say = (descriptor: GoalsText) => text(descriptor);
  const client = useClient();
  const queryClient = useQueryClient();
  const id = useId();
  const [note, setNote] = useState("");
  const tooLong = noteTooLong(note);

  const close = useMutation({
    mutationFn: (input: { note: string | null }) =>
      closeGoal(client, { id: goal.id, expectedVersion: goal.version, ...input }),
    onSuccess: async () => {
      setNote("");
      toast.success({ key: "modules.goals.close.closed" } satisfies GoalsText);
      await invalidateGoals(queryClient);
    },
    onError: (error, input) => {
      if (isStaleGoal(error)) {
        toast.error(errorToastText(ErrorCode.Conflict), {
          action: { kind: "reload", run: () => void invalidateGoals(queryClient) },
        });
        return;
      }
      toast.error(errorToastText(failureCode(error)), {
        action: { kind: "retry", run: () => close.mutate(input) },
      });
    },
  });

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      returnFocusTo={returnFocusTo}
      title={{ key: "modules.goals.close.title" } satisfies GoalsText}
      description={{ key: "modules.goals.close.description" } satisfies GoalsText}
      confirmLabel={{ key: "modules.goals.close.action" } satisfies GoalsText}
      confirmDisabled={tooLong || close.isPending}
      onConfirm={() => close.mutate({ note: note.trim() === "" ? null : note.trim() })}
    >
      <div className="flex flex-col gap-1">
        <label htmlFor={`${id}-note`} className="font-semibold">
          {say({ key: "modules.goals.close.note" })}
        </label>
        <textarea
          id={`${id}-note`}
          rows={3}
          value={note}
          aria-invalid={tooLong || undefined}
          aria-describedby={`${id}-hint${tooLong ? ` ${id}-error` : ""}`}
          className={`border-border-strong bg-surface text-text rounded-lg border px-3 py-2 ${tooLong ? "border-error border-2" : ""}`}
          onChange={(event) => setNote(event.target.value)}
        />
        <p id={`${id}-hint`} className="text-text-muted text-sm">
          {say({ key: "modules.goals.close.noteHint" })}
        </p>
        {tooLong && (
          <p id={`${id}-error`} className="text-error text-sm font-semibold">
            {say({ key: "modules.goals.close.noteTooLong" })}
          </p>
        )}
      </div>
    </ConfirmDialog>
  );
}
