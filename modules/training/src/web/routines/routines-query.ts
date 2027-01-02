import { queryOptions } from "@tanstack/react-query";
import { type Capabilities, valueOf, type WellkinClient } from "@wellkin/client";
import type { TagItem } from "../personal-tags-query.ts";
import {
  ROUTINE_GROUPS_KEY,
  ROUTINE_KEY,
  ROUTINES_KEY,
  SYSTEM_ROUTINES_KEY,
} from "../routine-keys.ts";

/** A routine as the list shows it. */
export type RoutineSummary =
  Capabilities["modules.training.listRoutines"]["output"]["items"][number];
/** The same, with the user's own tags on it. */
export type TaggedRoutine = RoutineSummary & { personalTags: readonly TagItem[] };
/** A routine in full, with what its page shows of the exercises it uses. */
export type Routine = Capabilities["modules.training.getRoutine"]["output"];
/** What a routine's page shows of an exercise it uses. */
export type RoutineExercise = Routine["exercises"][number];

/**
 * The system's routines and the user's own, retired ones included, and any favourite that is no
 * longer listed. The list leaves out the retired until asked.
 */
export const routinesQuery = (client: WellkinClient) =>
  queryOptions({
    queryKey: ROUTINES_KEY,
    queryFn: ({ signal }) =>
      valueOf(client.invoke("modules.training.listRoutines", { includeRetired: true }, { signal })),
  });

/** Every system routine, for administrators: those not ready to use and the retired ones too. */
export const systemRoutinesQuery = (client: WellkinClient) =>
  queryOptions({
    queryKey: SYSTEM_ROUTINES_KEY,
    queryFn: ({ signal }) =>
      valueOf(
        client.invoke("modules.training.listSystemRoutines", { includeRetired: true }, { signal }),
      ),
  });

export const routineQuery = (client: WellkinClient, id: string) =>
  queryOptions({
    queryKey: [...ROUTINE_KEY, id],
    queryFn: ({ signal }) =>
      valueOf(client.invoke("modules.training.getRoutine", { id }, { signal })),
  });

/** The user's display preferences, for their unit system. */
export const prefsQuery = (client: WellkinClient) =>
  queryOptions({
    queryKey: ["core.prefs.get"],
    queryFn: ({ signal }) => valueOf(client.invoke("core.prefs.get", {}, { signal })),
  });

/** A group of Wellkin's routines the user can see, with its routines in its order. */
export type RoutineGroupItem =
  Capabilities["modules.training.listRoutineGroups"]["output"]["items"][number];

/** Every group the user can see, by name. */
export const routineGroupsQuery = (client: WellkinClient) =>
  queryOptions({
    queryKey: ROUTINE_GROUPS_KEY,
    queryFn: ({ signal }) =>
      valueOf(client.invoke("modules.training.listRoutineGroups", {}, { signal })),
  });
