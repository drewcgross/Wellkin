import { queryOptions } from "@tanstack/react-query";
import { type Capabilities, valueOf, type WellkinClient } from "@wellkin/client";

/** A routine as the list shows it. */
export type RoutineSummary =
  Capabilities["modules.training.listRoutines"]["output"]["items"][number];
/** A routine in full, with what its page shows of the exercises it uses. */
export type Routine = Capabilities["modules.training.getRoutine"]["output"];
/** What a routine's page shows of an exercise it uses. */
export type RoutineExercise = Routine["exercises"][number];

/** The system's routines and the user's own. */
export const routinesQuery = (client: WellkinClient) =>
  queryOptions({
    queryKey: ["modules.training.listRoutines"],
    queryFn: ({ signal }) =>
      valueOf(client.invoke("modules.training.listRoutines", {}, { signal })),
  });

export const routineQuery = (client: WellkinClient, id: string) =>
  queryOptions({
    queryKey: ["modules.training.getRoutine", id],
    queryFn: ({ signal }) =>
      valueOf(client.invoke("modules.training.getRoutine", { id }, { signal })),
  });

/** The user's display preferences, for their unit system. */
export const prefsQuery = (client: WellkinClient) =>
  queryOptions({
    queryKey: ["core.prefs.get"],
    queryFn: ({ signal }) => valueOf(client.invoke("core.prefs.get", {}, { signal })),
  });
