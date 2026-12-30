import { useMutation, useQueries, useQueryClient } from "@tanstack/react-query";
import { type Capabilities, FailedResult, useClient } from "@wellkin/client";
import { ErrorCode } from "@wellkin/core";
import {
  BackLink,
  errorToastText,
  type FieldErrors,
  FocusedTask,
  type FocusedTaskBack,
  PageLoad,
  type PageQuery,
  toast,
  useLeaveTask,
  useTaskOrigin,
} from "@wellkin/core/web";
import { useState } from "react";
import { useParams } from "react-router";
import {
  checkDraft,
  choicesFor,
  draftOf,
  failureErrors,
  keptOf,
  rebased,
  sameDraft,
} from "./exercise-draft.ts";
import { ExerciseFields } from "./exercise-fields.tsx";
import { useExerciseScope } from "./exercise-scope.tsx";
import {
  type Choices,
  type Exercise,
  exerciseChoicesQuery,
  exerciseQuery,
  invalidateExercises,
} from "./exercises-query.ts";
import { type TrainingText, useTrainingText } from "./training-text.ts";

type EditExerciseInput = Capabilities["modules.training.editExercise"]["input"];

interface EditExerciseData {
  exercise: Exercise;
  choices: Choices;
}

/**
 * Edit exercise at `/training/exercises/:exercise/edit`, a focused task over one of the user's own
 * exercises, retired or not, or in the Training catalogue over a system exercise. Cancel returns
 * where it was started, the exercise by default, and so does saving. An exercise not changed
 * here, or one that doesn't exist, has nothing to edit.
 */
export function EditExercisePage() {
  const client = useClient();
  const scope = useExerciseScope();
  const id = useParams().exercise ?? "";
  const page = useQueries({
    queries: [exerciseQuery(client, id), exerciseChoicesQuery(client)],
    combine: ([exercise, choices]): PageQuery<EditExerciseData | null> => {
      const all = [exercise, choices];
      const refetch = () => Promise.all(all.map((query) => query.refetch()));
      const missing =
        exercise.error instanceof FailedResult &&
        exercise.error.failure.code === ErrorCode.NotFound;
      if (missing) return { status: "success", data: null, refetch };
      if (exercise.isSuccess && choices.isSuccess) {
        return {
          status: "success",
          data: { exercise: exercise.data, choices: choices.data },
          refetch,
        };
      }
      return { status: all.some((query) => query.isError) ? "error" : "pending", refetch };
    },
  });
  return (
    <PageLoad query={page}>
      {(data) =>
        data === null || !scope.changes(data.exercise) ? (
          <NothingToEdit id={id} />
        ) : (
          // Keyed by exercise, so opening another exercise's editor starts from that exercise.
          <EditExercise key={data.exercise.id} {...data} />
        )
      }
    </PageLoad>
  );
}

/**
 * The exercise as the form opened it. A newer version loaded meanwhile, such as on returning to
 * the window, never replaces what the user is typing: saving finds the change and offers Reload,
 * which brings the form up to the exercise as it is now, keeping what the user changed.
 */
function EditExercise(latest: EditExerciseData) {
  const client = useClient();
  const queryClient = useQueryClient();
  const [shown, setShown] = useState(latest);
  const back = useTaskOrigin({
    to: useExerciseScope().exercisePath(shown.exercise.id),
    label: { key: "modules.training.edit.back" } satisfies TrainingText,
  });
  const reload = async (): Promise<void> => {
    try {
      await invalidateExercises(queryClient);
      const exercise = await queryClient.fetchQuery(exerciseQuery(client, shown.exercise.id));
      setShown({ exercise, choices: shown.choices });
    } catch (error) {
      const code = error instanceof FailedResult ? error.failure.code : ErrorCode.Internal;
      toast.error(errorToastText(code), { action: { kind: "retry", run: () => void reload() } });
    }
  };
  return (
    <EditExerciseForm
      exercise={shown.exercise}
      choices={shown.choices}
      back={back}
      onReload={() => void reload()}
    />
  );
}

interface EditExerciseFormProps {
  exercise: Exercise;
  choices: Choices;
  back: FocusedTaskBack;
  /** Loads the exercise as it is now, once a save finds it changed. */
  onReload: () => void;
}

/**
 * Every field of the exercise, saved whole against the version shown so a stale edit never
 * overwrites newer data. A retired choice the exercise already names stays offered; a field the
 * user changed keeps their value when Reload brings in a newer version, the rest follow it.
 */
function EditExerciseForm({ exercise, choices, back, onReload }: EditExerciseFormProps) {
  const client = useClient();
  const queryClient = useQueryClient();
  const leave = useLeaveTask();
  const scope = useExerciseScope();
  const [initial, setInitial] = useState(() => draftOf(exercise));
  const [draft, setDraft] = useState(initial);
  const [version, setVersion] = useState(exercise.version);
  if (exercise.version !== version) {
    // Reloaded: the newer version becomes what the edit is measured and saved against.
    const reloaded = draftOf(exercise);
    setVersion(exercise.version);
    setInitial(reloaded);
    setDraft(rebased(draft, initial, reloaded));
  }
  const [errors, setErrors] = useState<FieldErrors>({});
  const kept = keptOf(exercise);

  const save = useMutation({
    mutationFn: (input: EditExerciseInput) => scope.edit(client, input),
    onSuccess: async () => {
      toast.success({ key: "modules.training.edit.saved" } satisfies TrainingText);
      await invalidateExercises(queryClient);
      leave(back);
    },
    onError: (error, input) => {
      const failure = error instanceof FailedResult ? error.failure : null;
      if (failure?.code === ErrorCode.Conflict) {
        toast.error(errorToastText(ErrorCode.Conflict), {
          action: { kind: "reload", run: onReload },
        });
        return;
      }
      const fieldErrors = failure ? failureErrors(failure) : {};
      if (Object.keys(fieldErrors).length > 0) {
        setErrors(fieldErrors);
        return;
      }
      const code: ErrorCode = failure?.code ?? ErrorCode.Internal;
      toast.error(errorToastText(code), {
        action: { kind: "retry", run: () => save.mutate(input) },
      });
    },
  });

  const submit = () => {
    const checked = checkDraft(draft, kept, { system: scope.system });
    if ("errors" in checked) {
      setErrors(checked.errors);
      return;
    }
    setErrors({});
    if (sameDraft(draft, initial)) {
      leave(back);
      return;
    }
    save.mutate({ id: exercise.id, expectedVersion: exercise.version, ...checked.input });
  };

  return (
    <FocusedTask
      heading={{ key: "modules.training.edit.title" } satisfies TrainingText}
      back={back}
      dirty={!sameDraft(draft, initial)}
      saving={save.isPending}
      submitLabel={{ key: "core.actions.save" }}
      onSubmit={submit}
    >
      <ExerciseFields
        draft={draft}
        onChange={(change) => setDraft((current) => ({ ...current, ...change }))}
        errors={errors}
        choices={choicesFor(choices, exercise)}
        kept={kept}
      />
    </FocusedTask>
  );
}

/** No exercise of the user's own to edit here, with the way to it. */
function NothingToEdit({ id }: { id: string }) {
  const say = useTrainingText();
  const { exercisePath } = useExerciseScope();
  return (
    <div className="flex max-w-xl flex-col gap-2">
      <BackLink
        back={{
          to: exercisePath(id),
          label: { key: "modules.training.edit.back" } satisfies TrainingText,
        }}
      />
      <h2 className="text-3xl">{say({ key: "modules.training.edit.title" })}</h2>
      <p>{say({ key: "modules.training.detail.notFound" })}</p>
    </div>
  );
}
