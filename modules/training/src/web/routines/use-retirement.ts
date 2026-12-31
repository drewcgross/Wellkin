import {
  type QueryClient,
  useIsMutating,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import {
  type Capabilities,
  FailedResult,
  useClient,
  valueOf,
  type WellkinClient,
} from "@wellkin/client";
import { ErrorCode } from "@wellkin/core";
import { errorToastText, toast } from "@wellkin/core/web";
import type { TrainingText } from "../training-text.ts";
import { type Routine, ROUTINES_KEY, routineQuery } from "./routines-query.ts";

type RoutineList = Capabilities["modules.training.listRoutines"]["output"];

const DONE = {
  retire: { key: "modules.training.routines.retiredToast" },
  restore: { key: "modules.training.routines.restoredToast" },
} as const satisfies Record<string, TrainingText>;
const FAILED = {
  retire: { key: "modules.training.routines.retireFailed" },
  restore: { key: "modules.training.routines.restoreFailed" },
} as const satisfies Record<string, TrainingText>;

/** Shows `routine` as just saved, on its page and in the list, before either loads again. */
function showSaved(queryClient: QueryClient, client: WellkinClient, routine: Routine) {
  queryClient.setQueryData(routineQuery(client, routine.id).queryKey, routine);
  queryClient.setQueryData<RoutineList>(
    ROUTINES_KEY,
    (list) =>
      list && {
        ...list,
        items: list.items.map((item) =>
          item.id === routine.id ? { ...item, retiredAt: routine.retiredAt } : item,
        ),
      },
  );
  void queryClient.invalidateQueries({ queryKey: ROUTINES_KEY });
}

/**
 * Retires `routine`, with Undo, or restores it. One change at a time, whichever button asks:
 * Undo and Restore can both be in reach. Changed since it was opened, it can be loaded again.
 */
export function useRetirement(routine: Routine, onFocusLeft: () => void) {
  const client = useClient();
  const queryClient = useQueryClient();
  const mutationKey = ["routine-retirement", routine.id];
  const change = useMutation({
    mutationKey,
    mutationFn: ({ action, version }: { action: keyof typeof DONE; version: number }) =>
      valueOf(
        client.invoke(
          action === "retire"
            ? "modules.training.retireRoutine"
            : "modules.training.restoreRoutine",
          { id: routine.id, expectedVersion: version },
        ),
      ),
    onSuccess: (saved, { action }) => {
      showSaved(queryClient, client, saved);
      toast.success(
        DONE[action],
        action === "retire"
          ? { action: { kind: "undo", run: fromToast("restore", saved.version) } }
          : {},
      );
    },
    onError: (error, { action, version }) => {
      if (error instanceof FailedResult && error.failure.code === ErrorCode.Conflict) {
        const reload = () => {
          onFocusLeft();
          void queryClient.invalidateQueries({
            queryKey: routineQuery(client, routine.id).queryKey,
          });
          void queryClient.invalidateQueries({ queryKey: ROUTINES_KEY });
        };
        toast.error(errorToastText(ErrorCode.Conflict), {
          action: { kind: "reload", run: reload },
        });
        return;
      }
      toast.error(FAILED[action], { action: { kind: "retry", run: fromToast(action, version) } });
    },
  });
  const start = (action: keyof typeof DONE, version: number) => {
    if (queryClient.isMutating({ mutationKey }) === 0) change.mutate({ action, version });
  };
  // The toast goes with the button that was pressed.
  const fromToast = (action: keyof typeof DONE, version: number) => () => {
    onFocusLeft();
    start(action, version);
  };
  return {
    isPending: useIsMutating({ mutationKey }) > 0,
    retire: () => start("retire", routine.version),
    restore: () => start("restore", routine.version),
  };
}
