import {
  type QueryClient,
  queryOptions,
  useMutation,
  useMutationState,
  useQuery,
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
import { ROUTINES_KEY } from "./routines/routines-query.ts";

type Favourites = Capabilities["modules.training.listFavourites"]["output"];

const FAVOURITES_KEY = ["modules.training.listFavourites"];
const SET_FAVOURITE = "modules.training.favourite";

/** The ids of the user's favourite exercises and routines. */
export const favouritesQuery = (client: WellkinClient) =>
  queryOptions({
    queryKey: FAVOURITES_KEY,
    queryFn: ({ signal }) =>
      valueOf(client.invoke("modules.training.listFavourites", {}, { signal })),
  });

/** What a favourite is one of. */
export type FavouriteKind = "exercise" | "routine";

/** Where each kind's favourites are listed, and how one is marked or unmarked. */
const KINDS = {
  exercise: {
    list: "exercises",
    set: (client: WellkinClient, exercise: string, favourite: boolean) =>
      client.invoke("modules.training.setFavourite", { exercise, favourite }),
  },
  routine: {
    list: "routines",
    set: (client: WellkinClient, routine: string, favourite: boolean) =>
      client.invoke("modules.training.setRoutineFavourite", { routine, favourite }),
  },
} as const;

/** An exercise or a routine as a favourite toggle names it. */
export interface FavouriteSubject {
  id: string;
  name: string;
}

/** A favourite as Wellkin kept it, with the name to announce it by. */
export interface KeptFavourite {
  name: string;
  favourite: boolean;
}

/**
 * Reads the routines again if routine `id` isn't among them: one that is retired, or Wellkin's and
 * not ready, is listed only once it is a favourite.
 */
async function relistRoutines(queryClient: QueryClient, id: string) {
  const queryKey = ROUTINES_KEY;
  const listed =
    queryClient.getQueryData<Capabilities["modules.training.listRoutines"]["output"]>(queryKey);
  if (listed && !listed.items.some((routine) => routine.id === id)) {
    await queryClient.invalidateQueries({ queryKey });
  }
}

/**
 * Whether `item` is one of the user's favourites, and the way to mark or unmark it. A change shows
 * at once; a press while Wellkin has yet to keep it does nothing. A failure puts it back and says
 * so, offering Retry.
 */
export function useFavourite(kind: FavouriteKind, item: FavouriteSubject) {
  const client = useClient();
  const queryClient = useQueryClient();
  const favourites = useQuery(favouritesQuery(client));
  const { list, set } = KINDS[kind];
  const mutationKey = [SET_FAVOURITE, kind, item.id];
  // What is being saved, wherever it was pressed: every star of the item shows it.
  const saving = useMutationState({
    filters: { mutationKey, status: "pending" },
    select: ({ state }) => state.variables === true,
  }).at(-1);
  const mutation = useMutation({
    mutationKey,
    mutationFn: async (favourite: boolean): Promise<KeptFavourite> => {
      const result = await set(client, item.id, favourite);
      if (!result.ok) throw new FailedResult(result.error);
      return { name: item.name, favourite: result.value.favourite };
    },
    onSuccess: async (kept) => {
      if (kind === "routine" && kept.favourite) await relistRoutines(queryClient, item.id);
      if (queryClient.getQueryData(FAVOURITES_KEY) === undefined) {
        await queryClient.invalidateQueries({ queryKey: FAVOURITES_KEY });
        return;
      }
      queryClient.setQueryData<Favourites>(FAVOURITES_KEY, (was) => {
        if (was === undefined) return was;
        const others = was[list].filter((id) => id !== item.id);
        return { ...was, [list]: kept.favourite ? [...others, item.id] : others };
      });
    },
    onError: (error, favourite) => {
      const code = error instanceof FailedResult ? error.failure.code : ErrorCode.Internal;
      toast.error(errorToastText(code), {
        action: { kind: "retry", run: () => mutation.mutate(favourite) },
      });
    },
  });
  const pending = saving !== undefined;
  const on = saving ?? favourites.data?.[list].includes(item.id) ?? false;
  return {
    on,
    pending,
    toggle: () => {
      if (!pending) mutation.mutate(!on);
    },
  };
}

const isKept = (data: unknown): data is KeptFavourite =>
  typeof data === "object" && data !== null && "name" in data && "favourite" in data;

/** The favourite of `kind` Wellkin kept most recently, to announce, or none yet. */
export function useLastKeptFavourite(kind: FavouriteKind): KeptFavourite | undefined {
  const kept = useMutationState({
    filters: { mutationKey: [SET_FAVOURITE, kind], status: "success" },
    select: (mutation) => mutation.state.data,
  });
  return kept.filter(isKept).at(-1);
}
