import { queryOptions } from "@tanstack/react-query";
import { type Capabilities, valueOf, type WellkinClient } from "@wellkin/client";

/** An exercise as the library lists it. */
export type ExerciseSummary =
  Capabilities["modules.training.listExercises"]["output"]["items"][number];
/** An exercise in full. */
export type Exercise = Capabilities["modules.training.getExercise"]["output"];
export type Requirement = ExerciseSummary["equipmentRequirement"];

export const exercisesQuery = (client: WellkinClient) =>
  queryOptions({
    queryKey: ["modules.training.listExercises"],
    queryFn: ({ signal }) =>
      valueOf(client.invoke("modules.training.listExercises", {}, { signal })),
  });

export const exerciseQuery = (client: WellkinClient, id: string) =>
  queryOptions({
    queryKey: ["modules.training.getExercise", id],
    queryFn: ({ signal }) =>
      valueOf(client.invoke("modules.training.getExercise", { id }, { signal })),
  });

/** An exercise's variation, as its page lists it. */
export type Variation = Capabilities["modules.training.listVariations"]["output"]["items"][number];

export const variationsQuery = (client: WellkinClient, id: string) =>
  queryOptions({
    queryKey: ["modules.training.listVariations", id],
    queryFn: ({ signal }) =>
      valueOf(client.invoke("modules.training.listVariations", { id }, { signal })),
  });
