import {
  type QueryClient,
  useIsMutating,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { type Capabilities, useClient, valueOf, type WellkinClient } from "@wellkin/client";
import { ErrorCode } from "@wellkin/core";
import { isFailure } from "../is-failure.ts";
import { errorToastText, toast } from "@wellkin/core/web";
import type { TrainingText } from "../training-text.ts";
import { invalidateRoutineLists } from "../routine-keys.ts";
import { retireOnce } from "./retire-once.ts";
import { type RoutineScope, useRoutineScope } from "./routine-scope.tsx";
import { type Routine, routineQuery } from "./routines-query.ts";

type RoutineList = Capabilities["modules.training.listRoutines"]["output"];

const DONE = {
  retire: { key: "modules.training.routines.retiredToast" },
  restore: { key: "modules.training.routines.restoredToast" },
} as const satisfies Record<string, TrainingText>;
const FAILED = {
  retire: { key: "modules.training.routines.retireFailed" },
  restore: { key: "modules.training.routines.restoreFailed" },
} as const satisfies Record<string, TrainingText>;

/** Shows `routine` as just saved, on its page and in its list, before either loads again. */
function showSaved(
  queryClient: QueryClient,
  client: WellkinClient,
  { listKey }: RoutineScope,
  routine: Routine,
) {
  queryClient.setQueryData(routineQuery(client, routine.id).queryKey, routine);
  queryClient.setQueryData<RoutineList>(
    listKey,
    (list) =>
      list && {
        ...list,
        items: list.items.map((item) =>
          item.id === routine.id ? { ...item, retiredAt: routine.retiredAt } : item,
        ),
      },
  );
  void invalidateRoutineLists(queryClient);
}

/**
 * Retires `routine`, with Undo, or restores it. One change at a time, whichever button asks:
 * Undo and Restore can both be in reach. Each takes away what the last one said. Changed since it
 * was opened, it can be loaded again.
 */
export function useRetirement(routine: Routine, onFocusLeft: () => void) {
  const client = useClient();
  const queryClient = useQueryClient();
  const scope = useRoutineScope();
  const subject = `routine-retirement-${routine.id}`;
  const mutationKey = [subject];
  const { queryKey } = routineQuery(client, routine.id);
  const change = useMutation({
    mutationKey,
    mutationFn: ({ action, version }: { action: keyof typeof DONE; version: number }) =>
      retireOnce({
        action,
        over: version,
        change: () => scope[action](client, { id: routine.id, expectedVersion: version }),
        read: () => valueOf(client.invoke("modules.training.getRoutine", { id: routine.id })),
      }),
    onSuccess: (saved, { action }) => {
      showSaved(queryClient, client, scope, saved);
      toast.success(
        DONE[action],
        action === "retire"
          ? { about: subject, action: { kind: "undo", run: fromToast("restore", saved.version) } }
          : { about: subject },
      );
    },
    onError: (error, { action, version }) => {
      if (isFailure(error, ErrorCode.Conflict)) {
        const reload = () => {
          onFocusLeft();
          void queryClient.invalidateQueries({ queryKey });
          void invalidateRoutineLists(queryClient);
        };
        toast.error(errorToastText(ErrorCode.Conflict), {
          about: subject,
          action: { kind: "reload", run: reload },
        });
        return;
      }
      toast.error(FAILED[action], {
        about: subject,
        action: { kind: "retry", run: fromToast(action, version) },
      });
    },
  });
  /** `opened` is the version to change if the routine itself is no longer kept. */
  const start = (action: keyof typeof DONE, opened: number) => {
    if (queryClient.isMutating({ mutationKey }) > 0) return;
    toast.dismiss(subject);
    // A toast can be older than what the user has done since.
    const now = queryClient.getQueryData<Routine>(queryKey);
    change.mutate({ action, version: now?.version ?? opened });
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
