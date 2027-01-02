import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import { ErrorCode } from "@wellkin/core";
import { errorToastText, toast } from "@wellkin/core/web";
import { systemRoutinesQuery } from "../../routines/routines-query.ts";
import { failureIn } from "../../use-storing.ts";
import type { GroupDraft } from "./group-draft.ts";
import { type AdministeredGroup, administeredGroupQuery } from "./groups-query.ts";
import type { GroupStorage } from "./use-group-storage.ts";

/** Reads the group again as it is stored now, to take it over the draft. */
export function useReloadGroup({
  storage: { about, mutationKey },
  onRead,
  onRetry,
}: {
  storage: GroupStorage;
  /** `over` is the draft there was when it was asked for. */
  onRead: (stored: AdministeredGroup, over: GroupDraft) => void;
  /** It couldn't be read, and the user chose to try again. */
  onRetry: () => void;
}) {
  const client = useClient();
  const queryClient = useQueryClient();
  const reload = useMutation({
    mutationKey,
    mutationFn: async ({ id }: { id: string; over: GroupDraft }) => {
      // What it says of its routines comes from the catalogue, so they are read again together.
      const [stored] = await Promise.all([
        queryClient.fetchQuery({ ...administeredGroupQuery(client, id), staleTime: 0 }),
        queryClient.fetchQuery({ ...systemRoutinesQuery(client), staleTime: 0 }),
      ]);
      return stored;
    },
    onSuccess: (stored, { over }) => onRead(stored, over),
    onError: (error) =>
      toast.error(errorToastText(failureIn(error)?.code ?? ErrorCode.Internal), {
        about,
        action: { kind: "retry", run: onRetry },
      }),
  });
  return (id: string, over: GroupDraft) => reload.mutate({ id, over });
}
