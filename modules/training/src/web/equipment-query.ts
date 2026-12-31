import { queryOptions, useQuery } from "@tanstack/react-query";
import { type Capabilities, useClient, valueOf, type WellkinClient } from "@wellkin/client";
import { type EquipmentFit, type FitRequirement, fitOf } from "../equipment-fit.ts";

/** The user's available equipment, as saved, with the version a save passes back. */
export type SavedEquipment = Capabilities["modules.training.getAvailableEquipment"]["output"];
/** Available equipment: not set up, none, or the items the user can use. */
export type Available = SavedEquipment["available"];
/** An equipment item the user can choose. */
export type EquipmentItem =
  Capabilities["modules.training.listEquipment"]["output"]["items"][number];

export const availableEquipmentQuery = (client: WellkinClient) =>
  queryOptions({
    queryKey: ["modules.training.getAvailableEquipment"],
    queryFn: ({ signal }) =>
      valueOf(client.invoke("modules.training.getAvailableEquipment", {}, { signal })),
  });

export const equipmentChoicesQuery = (client: WellkinClient) =>
  queryOptions({
    queryKey: ["modules.training.listEquipment"],
    queryFn: ({ signal }) =>
      valueOf(client.invoke("modules.training.listEquipment", {}, { signal })),
  });

/** The equipment the user has; undefined while it loads or when it couldn't be loaded. */
export const useAvailableEquipment = (): Available | undefined =>
  useQuery(availableEquipmentQuery(useClient())).data?.available;

/**
 * Whether an exercise needing equipment fits the user's: null while the list loads or fails, when
 * it isn't set up, and for an exercise that needs none or whose equipment isn't specified.
 */
export function useEquipmentFit(
  requirement: FitRequirement,
): Exclude<EquipmentFit, "notEnoughInformation"> | null {
  const query = useQuery(availableEquipmentQuery(useClient()));
  if (!query.isSuccess || requirement.kind !== "needs") return null;
  const fit = fitOf(requirement, query.data.available);
  return fit === "notEnoughInformation" ? null : fit;
}
