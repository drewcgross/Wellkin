import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { type Capabilities, FailedResult, useClient } from "@wellkin/client";
import { ErrorCode, newEntityId } from "@wellkin/core";
import {
  errorToastText,
  type FieldErrors,
  FocusedTask,
  PageLoad,
  toast,
  useClock,
  useLeaveTask,
  useTaskOrigin,
} from "@wellkin/core/web";
import { useState } from "react";
import { NOTHING_KEPT } from "../exercise-definition.ts";
import {
  checkDraft,
  EMPTY_DRAFT,
  type ExerciseDraft,
  failureErrors,
  sameDraft,
} from "./exercise-draft.ts";
import { ExerciseFields } from "./exercise-fields.tsx";
import { useExerciseScope } from "./exercise-scope.tsx";
import { type Choices, exerciseChoicesQuery, invalidateExercises } from "./exercises-query.ts";
import type { TrainingText } from "./training-text.ts";

type CreateExerciseInput = Capabilities["modules.training.createExercise"]["input"];

/**
 * New exercise at `/training/exercises/new`, or in the Training catalogue a new system exercise:
 * the editor, empty, over the current choices.
 */
export function NewExercisePage() {
  const choices = useQuery(exerciseChoicesQuery(useClient()));
  return <PageLoad query={choices}>{(data) => <NewExerciseForm choices={data} />}</PageLoad>;
}

/**
 * An exercise, defined from scratch: only the name is required, and on a system exercise its
 * activity and whether it needs equipment too. A focused task, so leaving
 * with changes asks first and Cancel returns where it was started. Saved once the server
 * confirms, then opened; a retry of the same exercise reuses its id, so it is stored once.
 */
function NewExerciseForm({ choices }: { choices: Choices }) {
  const client = useClient();
  const clock = useClock();
  const queryClient = useQueryClient();
  const leave = useLeaveTask();
  const scope = useExerciseScope();
  const back = useTaskOrigin({
    to: scope.listPath,
    label: { key: "modules.training.exercises.backToList" } satisfies TrainingText,
  });
  const [draft, setDraft] = useState<ExerciseDraft>(EMPTY_DRAFT);
  const [errors, setErrors] = useState<FieldErrors>({});
  // The last exercise sent without a confirmed outcome; until the draft changes, sending again
  // resends it as it was, id included, so the server stores it at most once.
  const [pending, setPending] = useState<CreateExerciseInput | null>(null);

  const create = useMutation({
    mutationFn: (input: CreateExerciseInput) => scope.create(client, input),
    onSuccess: async (exercise) => {
      setPending(null);
      toast.success({ key: "modules.training.new.saved" } satisfies TrainingText);
      await invalidateExercises(queryClient);
      leave(scope.exercisePath(exercise.id));
    },
    onError: (error, input) => {
      const failure = error instanceof FailedResult ? error.failure : null;
      const fieldErrors = failure ? failureErrors(failure) : {};
      if (Object.keys(fieldErrors).some((field) => field !== "id")) {
        // The server refused this exercise, so a corrected one is a new exercise with a new id.
        setPending(null);
        setErrors(fieldErrors);
        return;
      }
      const code: ErrorCode = failure?.code ?? ErrorCode.Internal;
      toast.error(errorToastText(code), {
        action: { kind: "retry", run: () => create.mutate(input) },
      });
    },
  });

  const change = (next: Partial<ExerciseDraft>) => {
    setDraft((current) => ({ ...current, ...next }));
    setPending(null);
  };

  const submit = () => {
    if (pending) {
      create.mutate(pending);
      return;
    }
    const checked = checkDraft(draft, NOTHING_KEPT, { system: scope.system });
    if ("errors" in checked) {
      setErrors(checked.errors);
      return;
    }
    setErrors({});
    const input = { id: newEntityId(clock), ...checked.input };
    setPending(input);
    create.mutate(input);
  };

  return (
    <FocusedTask
      heading={{ key: "modules.training.new" } satisfies TrainingText}
      back={back}
      dirty={!sameDraft(draft, EMPTY_DRAFT)}
      saving={create.isPending}
      submitLabel={{ key: "modules.training.new.submit" } satisfies TrainingText}
      onSubmit={submit}
    >
      <ExerciseFields
        draft={draft}
        onChange={change}
        errors={errors}
        choices={choices}
        kept={NOTHING_KEPT}
      />
    </FocusedTask>
  );
}
