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
import { invalidateRoutineLists } from "../../routine-keys.ts";
import { useRoutineScope } from "../routine-scope.tsx";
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

/** A save sent, and the version it was sent over: 0 for a new routine. */
interface Try {
  input: RoutineInput;
  over: number;
}

/** What the server said went wrong, or null when nothing came back from it. */
const failureIn = (error: unknown): CapabilityFailure | null =>
  error instanceof FailedResult ? error.failure : null;

/** Whether a save that ended as `failed` may be stored all the same: its reply may be lost. */
const mayBeStored = (failed: CapabilityFailure | null) =>
  failed === null || failed.code === ErrorCode.Internal || failed.code === ErrorCode.Unavailable;

/**
 * Whether `stored` is what `tried` left: the very next version, holding what it sent. With any
 * other step between them someone else's change went over it, even one that put it back.
 */
const isLeftBy = (stored: Routine, { input, over }: Try) =>
  stored.version === over + 1 && holdsRoutine(stored, input);

/**
 * Saves a draft, as a new routine or over the version the editor opened, and says why when it
 * can't be. A create sent again keeps its id, so it is stored once, with what changed since. A
 * save stored though its reply was lost is known by its version and what it holds, so the next
 * goes over it, but never over someone else's.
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
  const scope = useRoutineScope();
  const [failure, setFailure] = useState<SaveFailure | null>(null);
  const newId = useRef<string | null>(null);
  /** The tries that may be stored though nothing said so, since the last save that was. */
  const unanswered = useRef<Try[]>([]);

  /** Sends `draft` over the version `over`, remembering it while it may be stored unsaid. */
  const send = async (id: string, over: number, draft: RoutineDraft) => {
    const input = inputOf(draft);
    try {
      return await (over === 0
        ? scope.create(client, { id, ...input })
        : scope.edit(client, { id, expectedVersion: over, ...input }));
    } catch (error) {
      const sent = routineInput.safeParse(input);
      if (sent.success && mayBeStored(failureIn(error))) {
        // Earlier ones stay: this one may not be stored, and then one of them is what is there.
        unanswered.current = [...unanswered.current, { input: sent.data, over }];
      }
      throw error;
    }
  };

  const store = async (draft: RoutineDraft) => {
    const id = routine?.id ?? (newId.current ??= nextId());
    try {
      return await send(id, routine?.version ?? 0, draft);
    } catch (error) {
      const failed = failureIn(error);
      // Deleted since an earlier try stored it: the next one starts anew.
      if (failed?.code === ErrorCode.NotFound) newId.current = null;
      if (failed?.code !== ErrorCode.Conflict || changedExerciseIn(failed) !== null) throw error;
      const stored = await valueOf(client.invoke("modules.training.getRoutine", { id }));
      if (!unanswered.current.some((tried) => isLeftBy(stored, tried))) throw error;
      return send(id, stored.version, draft);
    }
  };

  const save = useMutation({
    mutationFn: store,
    onSuccess: (saved, draft) => {
      unanswered.current = [];
      queryClient.setQueryData(routineQuery(client, saved.id).queryKey, saved);
      void invalidateRoutineLists(queryClient);
      onSaved(saved, draft);
    },
    onError: async (error, draft) => {
      const failed = failureIn(error);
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
            key: scope.system
              ? "modules.training.administration.routines.tooMany"
              : "modules.training.routines.editor.failure.tooManyRoutines",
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
              unanswered.current = [];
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
