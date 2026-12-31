import { useMutation, useQueryClient } from "@tanstack/react-query";
import { FailedResult, useClient, valueOf } from "@wellkin/client";
import { ErrorCode } from "@wellkin/core";
import { type SaveFailure, saveFailure } from "@wellkin/core/web";
import { useRef, useState } from "react";
import { z } from "zod";
import { exercisesIn, PRESCRIPTIONS_MAX, STEPS_MAX } from "../../../routine/routine-document.ts";
import { RoutineRule } from "../../../routine/routine-rules.ts";
import type { TrainingText } from "../../training-text.ts";
import { type Routine, ROUTINES_KEY, routineQuery } from "../routines-query.ts";
import { brokenRules } from "./draft-readiness.ts";
import { inputOf, type RoutineDraft } from "./routine-draft.ts";
import { partsOf } from "./unusable-text.ts";

const changedExercise = z.object({ exerciseId: z.string() });
const brokenDetails = z.object({
  violations: z.array(z.object({ field: z.string(), rule: z.string() })),
});

const isGone = ({ field, rule }: { field: string; rule: string }) =>
  partsOf(field).part === "exerciseId" &&
  (rule === RoutineRule.Unknown || rule === RoutineRule.Retired);

/** Why the routine is too big to save, or null. */
function tooBig(draft: RoutineDraft): SaveFailure | null {
  if (draft.steps.length > STEPS_MAX) {
    return {
      message: {
        key: "modules.training.routines.editor.failure.tooManySteps",
        values: { max: String(STEPS_MAX) },
      } satisfies TrainingText,
    };
  }
  if (!brokenRules(draft).has("steps")) return null;
  return {
    message: {
      key: "modules.training.routines.editor.failure.tooManySets",
      values: { max: String(PRESCRIPTIONS_MAX) },
    } satisfies TrainingText,
  };
}

/**
 * Saves a draft, as a new routine or over the version the editor opened, and says why when it
 * can't be. A create sent again before the draft changes keeps its id, so it is stored once.
 */
export function useSaveRoutine({
  routine,
  nextId,
  nameOfExercise,
  onSaved,
  onExerciseChanged,
  onReload,
}: {
  /** The routine as last saved; null for a new one. */
  routine: Pick<Routine, "id" | "version"> | null;
  nextId: () => string;
  /** What to call an exercise the draft uses. */
  nameOfExercise: (exerciseId: string) => string;
  onSaved: (saved: Routine, sent: RoutineDraft) => void;
  /** An exercise changed since a new step for it was added: brings those steps up to date. */
  onExerciseChanged: (exerciseId: string) => Promise<void>;
  /** The routine changed elsewhere, and the user chose the newer version over their draft. */
  onReload: () => void;
}) {
  const client = useClient();
  const queryClient = useQueryClient();
  const [failure, setFailure] = useState<SaveFailure | null>(null);
  const created = useRef<{ id: string; draft: RoutineDraft } | null>(null);

  const save = useMutation({
    mutationFn: (draft: RoutineDraft) => {
      if (routine !== null) {
        return valueOf(
          client.invoke("modules.training.editRoutine", {
            id: routine.id,
            expectedVersion: routine.version,
            ...inputOf(draft),
          }),
        );
      }
      if (created.current?.draft !== draft) created.current = { id: nextId(), draft };
      return valueOf(
        client.invoke("modules.training.createRoutine", {
          id: created.current.id,
          ...inputOf(draft),
        }),
      );
    },
    onSuccess: (saved, draft) => {
      queryClient.setQueryData(routineQuery(client, saved.id).queryKey, saved);
      void queryClient.invalidateQueries({ queryKey: ROUTINES_KEY });
      onSaved(saved, draft);
    },
    onError: async (error, draft) => {
      const failed = error instanceof FailedResult ? error.failure : null;
      const changed = changedExercise.safeParse(failed?.details);
      if (failed?.code === ErrorCode.Conflict && changed.success) {
        const { exerciseId } = changed.data;
        await onExerciseChanged(exerciseId);
        setFailure({
          message: {
            key: "modules.training.routines.editor.failure.exerciseChanged",
            values: { name: nameOfExercise(exerciseId) },
          } satisfies TrainingText,
        });
        return;
      }
      const broken = brokenDetails.safeParse(failed?.details);
      const gone = broken.success ? broken.data.violations.find(isGone) : undefined;
      const exerciseId = gone && exerciseOfStep(draft, partsOf(gone.field).id);
      setFailure(
        exerciseId === undefined
          ? saveFailure(failed?.code ?? ErrorCode.Internal, onReload)
          : {
              message: {
                key: "modules.training.routines.editor.failure.exerciseGone",
                values: { name: nameOfExercise(exerciseId) },
              } satisfies TrainingText,
            },
      );
    },
  });

  return {
    isSaving: save.isPending,
    isSaved: save.isSuccess,
    failure,
    clearFailure: () => setFailure(null),
    save: (draft: RoutineDraft) => {
      const refused = tooBig(draft);
      setFailure(refused);
      if (refused === null) save.mutate(draft);
    },
  };
}

const exerciseOfStep = ({ steps }: RoutineDraft, id: string): string | undefined =>
  exercisesIn(steps).find((step) => step.id === id)?.exerciseId;
