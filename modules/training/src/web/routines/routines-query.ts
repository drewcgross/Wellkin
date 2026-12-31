import { queryOptions } from "@tanstack/react-query";
import { type Capabilities, valueOf, type WellkinClient } from "@wellkin/client";
import type { TagItem } from "../personal-tags-query.ts";

/** A routine as the list shows it. */
export type RoutineSummary =
  Capabilities["modules.training.listRoutines"]["output"]["items"][number];
/** The same, with the user's own tags on it. */
export type TaggedRoutine = RoutineSummary & { personalTags: readonly TagItem[] };
/** A routine in full, with what its page shows of the exercises it uses. */
export type Routine = Capabilities["modules.training.getRoutine"]["output"];
/** What a routine's page shows of an exercise it uses. */
export type RoutineExercise = Routine["exercises"][number];

export const ROUTINES_KEY = ["modules.training.listRoutines"];
/** Every routine read in full. */
export const ROUTINE_KEY = ["modules.training.getRoutine"];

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
