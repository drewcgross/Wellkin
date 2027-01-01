import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useClient, valueOf } from "@wellkin/client";
import { ErrorCode } from "@wellkin/core";
import { errorToastText, toast } from "@wellkin/core/web";
import { isFailure } from "../../is-failure.ts";
import { invalidateRoutineLists } from "../../routine-keys.ts";
import type { TrainingText } from "../../training-text.ts";
import { type AdministeredGroup, administeredGroupQuery } from "./groups-query.ts";
import type { GroupStorage } from "./use-group-storage.ts";

export type Retirement = "retire" | "restore";

const CAPABILITY = {
  retire: "modules.training.retireRoutineGroup",
  restore: "modules.training.restoreRoutineGroup",
} as const;
const DONE = {
  retire: { key: "modules.training.administration.groups.retiredToast" },
  restore: { key: "modules.training.administration.groups.restoredToast" },
} as const satisfies Record<Retirement, TrainingText>;
const FAILED = {
  retire: { key: "modules.training.administration.groups.retireFailed" },
  restore: { key: "modules.training.administration.groups.restoreFailed" },
} as const satisfies Record<Retirement, TrainingText>;

/** Retires or restores the open group. What the editor holds is kept. */
export function useGroupRetirement({
  storage,
  onChanged,
  onReload,
  onRetry,
}: {
  storage: GroupStorage;
  onChanged: (saved: AdministeredGroup) => void;
  /** It changed elsewhere, and the user chose to see that. */
  onReload: () => void;
  /** It failed, and the user chose to try again. */
  onRetry: (action: Retirement) => void;
}) {
  const client = useClient();
  const queryClient = useQueryClient();
  const { about, mutationKey } = storage;
  const change = useMutation({
    mutationKey,
    mutationFn: ({ action, group }: { action: Retirement; group: AdministeredGroup }) =>
      storage.change(group, {
        make: (expectedVersion) =>
          valueOf(client.invoke(CAPABILITY[action], { id: group.id, expectedVersion })),
        isIn: ({ retiredAt }) => (retiredAt !== null) === (action === "retire"),
      }),
    onSuccess: (saved, { action }) => {
      storage.settled();
      queryClient.setQueryData(administeredGroupQuery(client, saved.id).queryKey, saved);
      void invalidateRoutineLists(queryClient);
      onChanged(saved);
      toast.success(DONE[action], { about });
    },
    onError: (error, asked) => {
      if (isFailure(error, ErrorCode.Conflict)) {
        toast.error(errorToastText(ErrorCode.Conflict), {
          about,
          action: { kind: "reload", run: onReload },
        });
        return;
      }
      toast.error(FAILED[asked.action], {
        about,
        action: { kind: "retry", run: () => onRetry(asked.action) },
      });
    },
  });
  /** Retires or restores `group`, as last saved. */
  return (action: Retirement, group: AdministeredGroup) => change.mutate({ action, group });
}
