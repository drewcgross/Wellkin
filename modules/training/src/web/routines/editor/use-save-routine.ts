import { useMutation, useQueryClient } from "@tanstack/react-query";
import { FailedResult, useClient, valueOf } from "@wellkin/client";
import { type CapabilityFailure, ErrorCode } from "@wellkin/core";
import { type SaveFailure, saveFailure } from "@wellkin/core/web";
import { useRef, useState } from "react";
import { z } from "zod";
import { exercisesIn } from "../../../routine/routine-document.ts";
import { holdsRoutine, routineInput, type RoutineInput } from "../../../routine/routine-input.ts";
import { RoutineRule } from "../../../routine/routine-rules.ts";
import type { TrainingText } from "../../training-text.ts";
import { ROUTINES_KEY } from "../../routine-keys.ts";
import { type Routine, routineQuery } from "../routines-query.ts";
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

const isTooMany = ({ field, rule }: { field: string; rule: string }) =>
  field === "id" && rule === RoutineRule.TooMany;

/**
 * Saves a draft, as a new routine or over the version the editor opened, and says why when it
 * can't be. A create sent again keeps its id, so it is stored once, with what changed since. A
 * save stored though its reply was lost is known by what it holds, so the next goes over it, but
 * never over someone else's.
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
  /** The routine changed elsewhere, and the user chose its newer version over their draft. */
  onReload: (id: string) => void;
}) {
  const client = useClient();
  const queryClient = useQueryClient();
  const [failure, setFailure] = useState<SaveFailure | null>(null);
  const newId = useRef<string | null>(null);
  /** What was sent since the last save known to be stored: a reply may have been lost. */
  const unanswered = useRef<RoutineInput[]>([]);

  const edit = ({ id, version }: Pick<Routine, "id" | "version">, draft: RoutineDraft) =>
    valueOf(
      client.invoke("modules.training.editRoutine", {
        id,
        expectedVersion: version,
        ...inputOf(draft),
      }),
    );

  const create = (id: string, draft: RoutineDraft) =>
    valueOf(client.invoke("modules.training.createRoutine", { id, ...inputOf(draft) }));

  const store = async (draft: RoutineDraft) => {
    const id = routine?.id ?? (newId.current ??= nextId());
    const sentBefore = unanswered.current;
    const sending = routineInput.safeParse(inputOf(draft));
    unanswered.current = [...sentBefore, ...(sending.success ? [sending.data] : [])];
    try {
      return await (routine === null ? create(id, draft) : edit(routine, draft));
    } catch (error) {
      const failed = error instanceof FailedResult ? error.failure : null;
      // Deleted since an earlier try stored it: the next one starts anew.
      if (failed?.code === ErrorCode.NotFound) newId.current = null;
      if (failed?.code !== ErrorCode.Conflict || changedExerciseIn(failed) !== null) throw error;
      const stored = await valueOf(client.invoke("modules.training.getRoutine", { id }));
      if (!sentBefore.some((sent) => holdsRoutine(stored, sent))) throw error;
      return edit(stored, draft);
    }
  };

  const save = useMutation({
    mutationFn: store,
    onSuccess: (saved, draft) => {
      unanswered.current = [];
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
          // Nothing can be saved until its changes are reviewed.
          ...(isToReview && { isFinal: true }),
        });
        return;
      }
      const broken = brokenDetails.safeParse(failed?.details);
      const violations = broken.success ? broken.data.violations : [];
      if (violations.some(isTooMany)) {
        // A routine is never deleted, so there is no room to make.
        setFailure({
          message: {
            key: "modules.training.routines.editor.failure.tooManyRoutines",
          } satisfies TrainingText,
          isFinal: true,
        });
        return;
      }
      const gone = violations.find(isGone);
      const exerciseId = gone && exerciseOfStep(draft, partsOf(gone.field).id);
      setFailure(
        exerciseId === undefined
          ? saveFailure(failed?.code ?? ErrorCode.Internal, () => {
              const id = routine?.id ?? newId.current;
              if (id !== null) onReload(id);
            })
          : {
              message: {
                key: "modules.training.routines.editor.failure.exerciseGone",
                values: { name: nameOfExercise(exerciseId) },
              } satisfies TrainingText,
              isFinal: true,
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
      setFailure(null);
      save.mutate(draft);
    },
  };
}

const exerciseOfStep = ({ steps }: RoutineDraft, id: string): string | undefined =>
  exercisesIn(steps).find((step) => step.id === id)?.exerciseId;
