import { useMutation, useQueryClient } from "@tanstack/react-query";
import { FailedResult, useClient } from "@wellkin/client";
import { ErrorCode } from "@wellkin/core";
import {
  ActionMenu,
  AddActionLink,
  Button,
  ButtonLink,
  ConfirmDialog,
  errorToastText,
  toast,
  useStartTaskHere,
  useText,
} from "@wellkin/core/web";
import { Pencil } from "lucide-react";
import { useRef, useState } from "react";
import { useExerciseScope } from "./exercise-scope.tsx";
import { type Exercise, invalidateExercises } from "./exercises-query.ts";
import type { TrainingText } from "./training-text.ts";
import { RetiredFromRoutines, useRoutinesUsing } from "./used-in-routines.tsx";

/**
 * What the user can do with their own exercise: Edit beside its name, the page's own action, and
 * Retire behind the exercise's ⋯ menu, with less emphasis. A retired exercise offers Restore in
 * its place. For the user's own neither asks first: each undoes the other. In the Training
 * catalogue, Retire first says that a system exercise leaves every user's library, as that reaches
 * past the administrator, and lists the system routines that use it, which keep it. Edit returns here.
 */
export function ExerciseActions({ exercise }: { exercise: Exercise }) {
  const text = useText();
  const startHere = useStartTaskHere({ key: "modules.training.edit.back" } satisfies TrainingText);
  const retire = useRetirement(exercise, "retire");
  const restore = useRetirement(exercise, "restore");
  const busy = retire.isPending || restore.isPending;
  const { editPath, system } = useExerciseScope();
  const menu = useRef<HTMLButtonElement | null>(null);
  const [confirming, setConfirming] = useState(false);
  const usedIn = useRoutinesUsing(exercise.id, system);
  return (
    <div className="flex items-center gap-2">
      <ButtonLink to={editPath(exercise.id)} state={startHere} variant="secondary">
        <Pencil aria-hidden className="size-5" />
        {text({ key: "modules.training.edit" } satisfies TrainingText)}
      </ButtonLink>
      {exercise.retiredAt === null ? (
        <ActionMenu
          ref={menu}
          label={
            {
              key: "modules.training.detail.actions",
              values: { name: exercise.name },
            } satisfies TrainingText
          }
          items={[
            {
              label: { key: "modules.training.retire" } satisfies TrainingText,
              onSelect: () => (system ? setConfirming(true) : retire.mutate()),
            },
          ]}
        />
      ) : (
        <Button variant="secondary" disabled={busy} onClick={() => restore.mutate()}>
          {text({ key: "modules.training.restore" } satisfies TrainingText)}
        </Button>
      )}
      {system && (
        <ConfirmDialog
          open={confirming}
          onOpenChange={setConfirming}
          returnFocusTo={menu}
          title={
            {
              key: "modules.training.administration.exercises.retireTitle",
              values: { name: exercise.name },
            } satisfies TrainingText
          }
          description={
            {
              key: "modules.training.administration.exercises.retireDescription",
            } satisfies TrainingText
          }
          confirmLabel={{ key: "modules.training.retire" } satisfies TrainingText}
          confirmDisabled={usedIn.isPending}
          onConfirm={() => retire.mutate()}
        >
          <RetiredFromRoutines query={usedIn} />
        </ConfirmDialog>
      )}
    </div>
  );
}

/** The way to add a description to the user's own exercise that has none. */
export function AddDescription({ exercise }: { exercise: Exercise }) {
  const startHere = useStartTaskHere({ key: "modules.training.edit.back" } satisfies TrainingText);
  const { editPath } = useExerciseScope();
  return (
    <AddActionLink
      label={{ key: "modules.training.detail.addDescription" } satisfies TrainingText}
      to={editPath(exercise.id)}
      state={startHere}
    />
  );
}

const DONE = {
  retire: { key: "modules.training.retired" },
  restore: { key: "modules.training.restored" },
} as const satisfies Record<string, TrainingText>;

/**
 * Retires or restores `exercise` against the version shown. Changed since, it reloads so the user
 * sees it as it is now and can act again.
 */
function useRetirement(exercise: Exercise, action: keyof typeof DONE) {
  const client = useClient();
  const queryClient = useQueryClient();
  const scope = useExerciseScope();
  const done = DONE[action];
  const mutation = useMutation({
    mutationFn: () => scope[action](client, { id: exercise.id, expectedVersion: exercise.version }),
    onSuccess: async () => {
      toast.success(done);
      await invalidateExercises(queryClient);
    },
    onError: (error) => {
      const code = error instanceof FailedResult ? error.failure.code : ErrorCode.Internal;
      if (code === ErrorCode.Conflict) {
        toast.error(errorToastText(code), {
          action: { kind: "reload", run: () => void invalidateExercises(queryClient) },
        });
        return;
      }
      toast.error(errorToastText(code), {
        action: { kind: "retry", run: () => mutation.mutate() },
      });
    },
  });
  return mutation;
}
