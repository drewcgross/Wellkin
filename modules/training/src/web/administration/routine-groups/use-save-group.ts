import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useClient, valueOf } from "@wellkin/client";
import { ErrorCode, newEntityId } from "@wellkin/core";
import { type SaveFailure, saveFailure, useClock } from "@wellkin/core/web";
import { useState } from "react";
import { z } from "zod";
import { RoutineRule } from "../../../routine/routine-rules.ts";
import { NAME_TAKEN } from "../../../vocabulary/administered-vocabularies.ts";
import { invalidateRoutineLists } from "../../routine-keys.ts";
import type { TrainingText } from "../../training-text.ts";
import { failureIn, useStoring } from "../../use-storing.ts";
import { type GroupDraft, groupInputOf, holdsGroup } from "./group-draft.ts";
import { type AdministeredGroup, administeredGroupQuery } from "./groups-query.ts";

const violationsIn = z.object({
  violations: z.array(z.object({ field: z.string(), rule: z.string() })),
});
/** What a routine that can't be in it is refused under, before its id. */
const ROUTINE = "routines.";

type Next = (saved: AdministeredGroup) => void;

/** Saves a group's draft, as a new one or over the version it opened, and says why it can't be. */
export function useSaveGroup({
  group,
  nameOfRoutine,
  onSaved,
  onNameTaken,
  onReload,
}: {
  /** The group as last saved; null for a new one. */
  group: Pick<AdministeredGroup, "id" | "version"> | null;
  nameOfRoutine: (id: string) => string;
  onSaved: (saved: AdministeredGroup, sent: GroupDraft) => void;
  onNameTaken: (name: string) => void;
  /** The group changed elsewhere, and the user chose its newer version over their draft. */
  onReload: (id: string) => void;
}) {
  const client = useClient();
  const queryClient = useQueryClient();
  const clock = useClock();
  const [failure, setFailure] = useState<SaveFailure | null>(null);
  const [refused, setRefused] = useState<string | null>(null);
  const clearFailure = () => {
    setFailure(null);
    setRefused(null);
  };
  const read = (id: string) =>
    valueOf(client.invoke("modules.training.getSystemRoutineGroup", { id }));
  const { store, settled, idSent } = useStoring<ReturnType<typeof groupInputOf>, AdministeredGroup>(
    {
      nextId: () => newEntityId(clock),
      create: async (id, input) => {
        const create = () =>
          valueOf(client.invoke("modules.training.createRoutineGroup", { id, ...input }));
        try {
          return await create();
        } catch (error) {
          if (failureIn(error)?.code !== ErrorCode.Conflict) throw error;
          try {
            await read(id);
          } catch (missing) {
            // Another group took the name at the same moment: asked again, the server says so.
            if (failureIn(missing)?.code === ErrorCode.NotFound) return create();
          }
          throw error;
        }
      },
      edit: (id, expectedVersion, input) =>
        valueOf(
          client.invoke("modules.training.editRoutineGroup", { id, expectedVersion, ...input }),
        ),
      read,
      holds: holdsGroup,
    },
  );

  const save = useMutation({
    mutationFn: ({ draft }: { draft: GroupDraft; next: Next | undefined }) =>
      store(group, groupInputOf(draft)),
    onSuccess: (saved, { draft, next }) => {
      settled();
      queryClient.setQueryData(administeredGroupQuery(client, saved.id).queryKey, saved);
      void invalidateRoutineLists(queryClient);
      onSaved(saved, draft);
      next?.(saved);
    },
    onError: (error, { draft }) => {
      const failed = failureIn(error);
      const details = violationsIn.safeParse(failed?.details);
      const violations = details.success ? details.data.violations : [];
      const isTaken = violations.some(({ field, rule }) => field === "name" && rule === NAME_TAKEN);
      if (isTaken) onNameTaken(draft.name);
      const gone = violations.find(({ field }) => field.startsWith(ROUTINE));
      if (gone !== undefined) {
        const id = gone.field.slice(ROUTINE.length);
        setRefused(id);
        // Retired or gone since the editor read them.
        void invalidateRoutineLists(queryClient);
        setFailure({
          message: {
            key: "modules.training.administration.groups.failure.routineGone",
            values: { name: nameOfRoutine(id) },
          } satisfies TrainingText,
          isFinal: true,
        });
      } else if (violations.some(({ rule }) => rule === RoutineRule.TooMany)) {
        // A group is never deleted, so there is no room to make.
        setFailure({
          message: {
            key: "modules.training.administration.groups.failure.tooMany",
          } satisfies TrainingText,
          isFinal: true,
        });
      } else if (failed?.code === ErrorCode.Conflict) {
        setFailure(
          saveFailure(failed.code, () => {
            const id = group?.id ?? idSent();
            settled();
            if (id !== null) onReload(id);
          }),
        );
      } else if (!isTaken) {
        setFailure({
          message: {
            key: "modules.training.administration.groups.failure",
          } satisfies TrainingText,
        });
      }
    },
  });

  return {
    isSaving: save.isPending,
    isSaved: save.isSuccess,
    failure,
    /** The routine it couldn't be saved with. */
    refused,
    clearFailure,
    /** Stores `draft`, and once it is stored does `next`. */
    save: (draft: GroupDraft, next?: Next) => {
      clearFailure();
      save.mutate({ draft, next });
    },
  };
}
