import { useMutation, useQueryClient } from "@tanstack/react-query";
import { FailedResult, useClient, valueOf } from "@wellkin/client";
import { type CapabilityFailure, ErrorCode } from "@wellkin/core";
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

const brokenDetails = z.object({
  violations: z.array(z.object({ field: z.string(), rule: z.string() })),
});

const changedExercise = z.object({ exerciseId: z.string() });

/** The exercise whose change since a step for it was added refused the save, or null. */
function changedExerciseIn({ code, details }: CapabilityFailure): string | null {
  const changed = changedExercise.safeParse(details);
  return code === ErrorCode.Conflict && changed.success ? changed.data.exerciseId : null;
}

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
 * can't be. A create sent again keeps its id, so it is stored once, with what changed since.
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
  /**
   * An exercise changed since a step not saved yet took it: brings those steps up to date, and
   * says whether that is left to the user in any of them.
   */
  onExerciseChanged: (exerciseId: string) => Promise<{ isToReview: boolean }>;
  /** The routine changed elsewhere, and the user chose the newer version over their draft. */
  onReload: () => void;
}) {
  const client = useClient();
  const queryClient = useQueryClient();
  const [failure, setFailure] = useState<SaveFailure | null>(null);
  const newId = useRef<string | null>(null);

  const edit = ({ id, version }: Pick<Routine, "id" | "version">, draft: RoutineDraft) =>
    valueOf(
      client.invoke("modules.training.editRoutine", {
        id,
        expectedVersion: version,
        ...inputOf(draft),
      }),
    );

  const create = async (draft: RoutineDraft) => {
    newId.current ??= nextId();
    const id = newId.current;
    try {
      return await valueOf(
        client.invoke("modules.training.createRoutine", { id, ...inputOf(draft) }),
      );
    } catch (error) {
      const failed = error instanceof FailedResult ? error.failure : null;
      // Deleted since an earlier try stored it: the next one starts anew.
      if (failed?.code === ErrorCode.NotFound) newId.current = null;
      const isStored = failed?.code === ErrorCode.Conflict && changedExerciseIn(failed) === null;
      if (!isStored) throw error;
      // An earlier try was stored though its reply was lost, and the draft has changed since.
      return edit(await valueOf(client.invoke("modules.training.getRoutine", { id })), draft);
    }
  };

  const save = useMutation({
    mutationFn: (draft: RoutineDraft) => (routine === null ? create(draft) : edit(routine, draft)),
    onSuccess: (saved, draft) => {
      queryClient.setQueryData(routineQuery(client, saved.id).queryKey, saved);
      void queryClient.invalidateQueries({ queryKey: ROUTINES_KEY });
      onSaved(saved, draft);
    },
    onError: async (error, draft) => {
      const failed = error instanceof FailedResult ? error.failure : null;
      const changedId = failed && changedExerciseIn(failed);
      if (changedId !== null) {
        const { isToReview } = await onExerciseChanged(changedId);
        setFailure({
          message: {
            key: isToReview
              ? "modules.training.routines.libraryChange.failure"
              : "modules.training.routines.editor.failure.exerciseChanged",
            values: { name: nameOfExercise(changedId) },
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
