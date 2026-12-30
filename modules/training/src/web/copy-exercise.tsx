import { useMutation, useQueryClient } from "@tanstack/react-query";
import { type Capabilities, FailedResult, useClient, valueOf } from "@wellkin/client";
import { ErrorCode, newEntityId } from "@wellkin/core";
import { Button, errorToastText, toast, useClock } from "@wellkin/core/web";
import { Copy } from "lucide-react";
import { useNavigate } from "react-router";
import { type Exercise, invalidateExercises } from "./exercises-query.ts";
import { editExercisePath } from "./paths.ts";
import { type TrainingText, useTrainingText } from "./training-text.ts";

type CopyExerciseInput = Capabilities["modules.training.copyExercise"]["input"];

/**
 * Make a copy: a new exercise of the user's own from `exercise`, opened in the editor straight
 * away, where Cancel and saving lead to the copy. A retry resends the same copy's id, so the copy
 * is made once.
 */
export function CopyExerciseButton({ exercise }: { exercise: Exercise }) {
  const say = useTrainingText();
  const client = useClient();
  const clock = useClock();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const copy = useMutation({
    mutationFn: (input: CopyExerciseInput) =>
      valueOf(client.invoke("modules.training.copyExercise", input)),
    onSuccess: async (copied) => {
      toast.success({ key: "modules.training.copied" } satisfies TrainingText);
      await invalidateExercises(queryClient);
      void navigate(editExercisePath(copied.id));
    },
    onError: (error, input) => {
      const code = error instanceof FailedResult ? error.failure.code : ErrorCode.Internal;
      toast.error(errorToastText(code), {
        action: { kind: "retry", run: () => copy.mutate(input) },
      });
    },
  });
  return (
    <Button
      variant="secondary"
      aria-disabled={copy.isPending}
      onClick={() => {
        if (!copy.isPending) copy.mutate({ id: newEntityId(clock), source: exercise.id });
      }}
    >
      <Copy aria-hidden className="size-5" />
      {say({ key: "modules.training.copy" })}
    </Button>
  );
}
