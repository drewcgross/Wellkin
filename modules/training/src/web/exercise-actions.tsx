import { useMutation, useQueryClient } from "@tanstack/react-query";
import { FailedResult, useClient, valueOf } from "@wellkin/client";
import { ErrorCode } from "@wellkin/core";
import {
  ActionMenu,
  Button,
  ButtonLink,
  errorToastText,
  TextLink,
  toast,
  useStartTaskHere,
  useText,
} from "@wellkin/core/web";
import { Pencil } from "lucide-react";
import { type Exercise, invalidateExercises } from "./exercises-query.ts";
import { editExercisePath } from "./paths.ts";
import { type TrainingText, useTrainingText } from "./training-text.ts";

/**
 * What the user can do with their own exercise: Edit beside its name, the page's own action, and
 * Retire behind the exercise's ⋯ menu, with less emphasis. A retired exercise offers Restore in
 * its place. Neither asks first: each undoes the other. Edit returns here.
 */
export function ExerciseActions({ exercise }: { exercise: Exercise }) {
  const text = useText();
  const startHere = useStartTaskHere({ key: "modules.training.edit.back" } satisfies TrainingText);
  const retire = useRetirement(exercise, "retire");
  const restore = useRetirement(exercise, "restore");
  const busy = retire.isPending || restore.isPending;
  return (
    <div className="flex items-center gap-2">
      <ButtonLink to={editExercisePath(exercise.id)} state={startHere} variant="secondary">
        <Pencil aria-hidden className="size-5" />
        {text({ key: "modules.training.edit" } satisfies TrainingText)}
      </ButtonLink>
      {exercise.retiredAt === null ? (
        <ActionMenu
          label={
            {
              key: "modules.training.detail.actions",
              values: { name: exercise.name },
            } satisfies TrainingText
          }
          items={[
            {
              label: { key: "modules.training.retire" } satisfies TrainingText,
              onSelect: () => retire.mutate(),
            },
          ]}
        />
      ) : (
        <Button variant="secondary" disabled={busy} onClick={() => restore.mutate()}>
          {text({ key: "modules.training.restore" } satisfies TrainingText)}
        </Button>
      )}
    </div>
  );
}

/** The way to add a description to the user's own exercise that has none. */
export function AddDescription({ exercise }: { exercise: Exercise }) {
  const say = useTrainingText();
  const startHere = useStartTaskHere({ key: "modules.training.edit.back" } satisfies TrainingText);
  return (
    <TextLink to={editExercisePath(exercise.id)} state={startHere}>
      {say({ key: "modules.training.detail.addDescription" })}
    </TextLink>
  );
}

const ACTIONS = {
  retire: {
    capability: "modules.training.retireExercise",
    done: { key: "modules.training.retired" },
  },
  restore: {
    capability: "modules.training.restoreExercise",
    done: { key: "modules.training.restored" },
  },
} as const satisfies Record<string, { capability: string; done: TrainingText }>;

/**
 * Retires or restores `exercise` against the version shown. Changed since, it reloads so the user
 * sees it as it is now and can act again.
 */
function useRetirement(exercise: Exercise, action: keyof typeof ACTIONS) {
  const client = useClient();
  const queryClient = useQueryClient();
  const { capability, done } = ACTIONS[action];
  const mutation = useMutation({
    mutationFn: () =>
      valueOf(client.invoke(capability, { id: exercise.id, expectedVersion: exercise.version })),
    onSuccess: async () => {
      toast.success(done);
      await invalidateExercises(queryClient);
    },
    onError: (error) => {
      const code = error instanceof FailedResult ? error.failure.code : ErrorCode.Internal;
      if (code === ErrorCode.Conflict) {
        toast.error(errorToastText(code), {
          onReload: () => void invalidateExercises(queryClient),
        });
        return;
      }
      toast.error(errorToastText(code), { onRetry: () => mutation.mutate() });
    },
  });
  return mutation;
}
