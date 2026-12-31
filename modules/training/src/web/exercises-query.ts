import { keepPreviousData, type QueryClient, queryOptions } from "@tanstack/react-query";
import { type Capabilities, valueOf, type WellkinClient } from "@wellkin/client";
import { ROUTINE_KEY, ROUTINES_KEY } from "./routines/routines-query.ts";

/** An exercise as the library lists it. */
export type ExerciseSummary =
  Capabilities["modules.training.listExercises"]["output"]["items"][number];
/** An exercise in full. */
export type Exercise = Capabilities["modules.training.getExercise"]["output"];
export type Requirement = ExerciseSummary["equipmentRequirement"];

/** The library; with `includeRetired`, the user's retired exercises too. */
export const exercisesQuery = (client: WellkinClient, includeRetired = false) =>
  queryOptions({
    queryKey: ["modules.training.listExercises", { includeRetired }],
    queryFn: ({ signal }) =>
      valueOf(client.invoke("modules.training.listExercises", { includeRetired }, { signal })),
    // Showing retired exercises or not keeps the list in place while the other loads.
    placeholderData: keepPreviousData,
  });

/** Every system exercise, for administrators; with `includeRetired`, retired ones too. */
export const systemExercisesQuery = (client: WellkinClient, includeRetired = false) =>
  queryOptions({
    queryKey: ["modules.training.listSystemExercises", { includeRetired }],
    queryFn: ({ signal }) =>
      valueOf(
        client.invoke("modules.training.listSystemExercises", { includeRetired }, { signal }),
      ),
    placeholderData: keepPreviousData,
  });

export const exerciseQuery = (client: WellkinClient, id: string) =>
  queryOptions({
    queryKey: ["modules.training.getExercise", id],
    queryFn: ({ signal }) =>
      valueOf(client.invoke("modules.training.getExercise", { id }, { signal })),
  });

/** What an exercise is defined from: getExerciseChoices's vocabularies and listEquipment's items. */
export type Choices = Capabilities["modules.training.getExerciseChoices"]["output"] & {
  equipment: readonly Capabilities["modules.training.listEquipment"]["output"]["items"][number][];
};

export const exerciseChoicesQuery = (client: WellkinClient) =>
  queryOptions({
    queryKey: ["modules.training.getExerciseChoices"],
    queryFn: async ({ signal }): Promise<Choices> => {
      const [vocabularies, equipment] = await Promise.all([
        valueOf(client.invoke("modules.training.getExerciseChoices", {}, { signal })),
        valueOf(client.invoke("modules.training.listEquipment", {}, { signal })),
      ]);
      return { ...vocabularies, equipment: equipment.items };
    },
  });

/**
 * Refetches every read an exercise's change shows in: the library, the Training catalogue's list,
 * exercises and variations, and the routines that use it.
 */
export const invalidateExercises = (queryClient: QueryClient) =>
  Promise.all([
    queryClient.invalidateQueries({ queryKey: ["modules.training.listExercises"] }),
    queryClient.invalidateQueries({ queryKey: ["modules.training.listSystemExercises"] }),
    queryClient.invalidateQueries({ queryKey: ["modules.training.getExercise"] }),
    queryClient.invalidateQueries({ queryKey: ["modules.training.listVariations"] }),
    queryClient.invalidateQueries({ queryKey: ROUTINES_KEY }),
    queryClient.invalidateQueries({ queryKey: ROUTINE_KEY }),
  ]);
/** An exercise's variation, as its page lists it. */
export type Variation = Capabilities["modules.training.listVariations"]["output"]["items"][number];

export const variationsQuery = (client: WellkinClient, id: string) =>
  queryOptions({
    queryKey: ["modules.training.listVariations", id],
    queryFn: ({ signal }) =>
      valueOf(client.invoke("modules.training.listVariations", { id }, { signal })),
  });
