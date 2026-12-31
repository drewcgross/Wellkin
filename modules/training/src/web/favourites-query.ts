import {
  queryOptions,
  useIsMutating,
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

type Favourites = Capabilities["modules.training.listFavourites"]["output"];

const FAVOURITES_KEY = ["modules.training.listFavourites"];
const SET_FAVOURITE = "modules.training.setFavourite";

/** The ids of the user's favourite exercises. */
export const favouritesQuery = (client: WellkinClient) =>
  queryOptions({
    queryKey: FAVOURITES_KEY,
    queryFn: ({ signal }) =>
      valueOf(client.invoke("modules.training.listFavourites", {}, { signal })),
  });

/** An exercise as a favourite toggle names it. */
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
 * Whether `exercise` is one of the user's favourites, and the way to mark or unmark it. A change
 * shows only once Wellkin has kept it: until then it is pending, and a press does nothing. A
 * failure leaves it as it was and says so, offering Retry.
 */
export function useFavourite(exercise: FavouriteSubject) {
  const client = useClient();
  const queryClient = useQueryClient();
  const favourites = useQuery(favouritesQuery(client));
  const mutationKey = [SET_FAVOURITE, exercise.id];
  const pending = useIsMutating({ mutationKey }) > 0;
  const mutation = useMutation({
    mutationKey,
    mutationFn: async (favourite: boolean): Promise<KeptFavourite> => {
      const result = await client.invoke(SET_FAVOURITE, { exercise: exercise.id, favourite });
      if (!result.ok) throw new FailedResult(result.error);
      return { name: exercise.name, favourite: result.value.favourite };
    },
    onSuccess: (kept) =>
      queryClient.setQueryData<Favourites>(FAVOURITES_KEY, (was) => {
        const others = (was?.exercises ?? []).filter((id) => id !== exercise.id);
        return {
          routines: was?.routines ?? [],
          exercises: kept.favourite ? [...others, exercise.id] : others,
        };
      }),
    onError: (error, favourite) => {
      const code = error instanceof FailedResult ? error.failure.code : ErrorCode.Internal;
      toast.error(errorToastText(code), {
        action: { kind: "retry", run: () => mutation.mutate(favourite) },
      });
    },
  });
  const on = favourites.data?.exercises.includes(exercise.id) ?? false;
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

/** The favourite Wellkin kept most recently, to announce, or none yet. */
export function useLastKeptFavourite(): KeptFavourite | undefined {
  const kept = useMutationState({
    filters: { mutationKey: [SET_FAVOURITE], status: "success" },
    select: (mutation) => mutation.state.data,
  });
  return kept.filter(isKept).at(-1);
}
