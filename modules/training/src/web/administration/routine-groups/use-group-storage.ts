import { useIsMutating, useQueryClient } from "@tanstack/react-query";
import { useClient, valueOf } from "@wellkin/client";
import { ErrorCode, newEntityId } from "@wellkin/core";
import { toast, useClock } from "@wellkin/core/web";
import { useId, useState } from "react";
import { failureIn, useStoring } from "../../use-storing.ts";
import { type groupInputOf, holdsGroup } from "./group-draft.ts";
import type { AdministeredGroup } from "./groups-query.ts";

/**
 * The open group as the server keeps it. Saving, retiring, restoring and reloading it each run
 * under `mutationKey`, and only through `begin`, so they never overlap and each knows what an
 * earlier one may have left stored.
 */
export function useGroupStorage(group: Pick<AdministeredGroup, "id"> | null) {
  const client = useClient();
  const queryClient = useQueryClient();
  const clock = useClock();
  const unsaved = useId();
  // Kept once a new group is created: under another key, its save would be forgotten.
  const [about] = useState(`routine-group-${group?.id ?? unsaved}`);
  const mutationKey = [about];
  const read = (id: string) =>
    valueOf(client.invoke("modules.training.getSystemRoutineGroup", { id }));
  const storing = useStoring<ReturnType<typeof groupInputOf>, AdministeredGroup>({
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
  });
  return {
    ...storing,
    mutationKey,
    /** What its toasts are about. */
    about,
    isBusy: useIsMutating({ mutationKey }) > 0,
    /** Does `task` unless another runs. What a toast offered is then out of date. */
    begin: (task: () => void) => {
      if (queryClient.isMutating({ mutationKey }) > 0) return;
      toast.dismiss(about);
      task();
    },
  };
}
export type GroupStorage = ReturnType<typeof useGroupStorage>;
