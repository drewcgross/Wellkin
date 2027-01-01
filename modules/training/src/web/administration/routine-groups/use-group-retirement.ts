import { useIsMutating, useMutation, useQueryClient } from "@tanstack/react-query";
import { useClient, valueOf } from "@wellkin/client";
import { ErrorCode } from "@wellkin/core";
import { errorToastText, toast } from "@wellkin/core/web";
import { isFailure } from "../../is-failure.ts";
import { invalidateRoutineLists } from "../../routine-keys.ts";
import { retireOnce } from "../../routines/retire-once.ts";
import type { TrainingText } from "../../training-text.ts";
import { type AdministeredGroup, administeredGroupQuery } from "./groups-query.ts";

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

/** Retires or restores the open group, one change at a time. What the editor holds is kept. */
export function useGroupRetirement({
  group,
  onChanged,
  onReload,
  onRetry,
}: {
  /** The group as last saved; null for a new one, which can't be retired. */
  group: Pick<AdministeredGroup, "id" | "version"> | null;
  onChanged: (saved: AdministeredGroup) => void;
  /** It changed elsewhere, and the user chose to see that. */
  onReload: () => void;
  /** It failed, and the user chose to try again. */
  onRetry: (action: Retirement) => void;
}) {
  const client = useClient();
  const queryClient = useQueryClient();
  const about = `routine-group-retirement-${group?.id ?? "new"}`;
  const mutationKey = [about];
  const change = useMutation({
    mutationKey,
    mutationFn: ({ action, id, version }: { action: Retirement; id: string; version: number }) =>
      retireOnce({
        action,
        over: version,
        change: () => valueOf(client.invoke(CAPABILITY[action], { id, expectedVersion: version })),
        read: () => valueOf(client.invoke("modules.training.getSystemRoutineGroup", { id })),
      }),
    onSuccess: (saved, { action }) => {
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
  return {
    isPending: useIsMutating({ mutationKey }) > 0,
    /** Retires or restores the group as last saved: `saved`, where that was just now. */
    change: (action: Retirement, saved = group) => {
      if (saved === null || queryClient.isMutating({ mutationKey }) > 0) return;
      toast.dismiss(about);
      change.mutate({ action, id: saved.id, version: saved.version });
    },
    /** The group was saved, so a failure to retry would be over an older version. */
    dismiss: () => toast.dismiss(about),
  };
}
