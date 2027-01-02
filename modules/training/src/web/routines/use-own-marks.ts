import { useQuery } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import { type Available, availableEquipmentQuery } from "../equipment-query.ts";
import { favouritesQuery } from "../favourites-query.ts";
import { type PersonalTag, personalTagsQuery } from "../personal-tags-query.ts";
import { useRoutineScope } from "./routine-scope.tsx";

/** What a user has none of in the Training catalogue: it lists routines, never whether they fit. */
const NO_FAVOURITES: { exercises: string[]; routines: string[] } = { exercises: [], routines: [] };
const NO_TAGS: PersonalTag[] = [];
const NOT_SET_UP: Available = { kind: "notSetUp" };
const NO_EQUIPMENT = { available: NOT_SET_UP };
const NONE_LOADING = {
  data: NO_EQUIPMENT,
  isPending: false,
  isError: false,
  refetch: () => Promise.resolve(),
};
const NO_LOADS: (typeof NONE_LOADING)[] = [];

/**
 * What the user has put on routines and exercises, and the equipment they have, loaded once
 * `isWanted`. An administrator over Wellkin's routines has none of it there, and none is asked for.
 */
export function useOwnMarks(isWanted = true) {
  const { system } = useRoutineScope();
  const client = useClient();
  const enabled = isWanted && !system;
  const marked = useQuery({ ...favouritesQuery(client), enabled });
  const tagged = useQuery({ ...personalTagsQuery(client), enabled });
  const equipment = useQuery({ ...availableEquipmentQuery(client), enabled });
  return system
    ? { favourites: NO_FAVOURITES, tags: NO_TAGS, equipment: NONE_LOADING, loads: NO_LOADS }
    : {
        favourites: marked.data,
        tags: tagged.data?.tags,
        equipment,
        /** What the favourites and tags wait for. */
        loads: [marked, tagged],
      };
}

/** The equipment a routine's page and its editor are read beside; undefined while it isn't known. */
export function useEquipmentBeside(): Available | undefined {
  const { system } = useRoutineScope();
  const saved = useQuery({ ...availableEquipmentQuery(useClient()), enabled: !system });
  return system ? NOT_SET_UP : saved.data?.available;
}
