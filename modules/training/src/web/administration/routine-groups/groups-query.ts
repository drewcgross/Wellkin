import { queryOptions } from "@tanstack/react-query";
import { type Capabilities, valueOf, type WellkinClient } from "@wellkin/client";
import { groupStanding } from "../../../routine/group-status.ts";
import {
  GROUPS_USING_KEY,
  SYSTEM_ROUTINE_GROUP_KEY,
  SYSTEM_ROUTINE_GROUPS_KEY,
} from "../../routine-keys.ts";

/** A group as administrators have it: every routine in it, the retired and not ready too. */
export type AdministeredGroup = Capabilities["modules.training.getSystemRoutineGroup"]["output"];
/** A routine in one. */
export type GroupRoutine = AdministeredGroup["routines"][number];

/** Every group, the retired ones too, by name. */
export const administeredGroupsQuery = (client: WellkinClient) =>
  queryOptions({
    queryKey: SYSTEM_ROUTINE_GROUPS_KEY,
    queryFn: ({ signal }) =>
      valueOf(client.invoke("modules.training.listSystemRoutineGroups", {}, { signal })),
  });

export const administeredGroupQuery = (client: WellkinClient, id: string) =>
  queryOptions({
    queryKey: [...SYSTEM_ROUTINE_GROUP_KEY, id],
    queryFn: ({ signal }) =>
      valueOf(client.invoke("modules.training.getSystemRoutineGroup", { id }, { signal })),
  });

/** The groups a system routine is in, but for the retired ones. */
export const groupsUsingQuery = (client: WellkinClient, routineId: string) =>
  queryOptions({
    queryKey: [...GROUPS_USING_KEY, routineId],
    queryFn: ({ signal }) =>
      valueOf(
        client.invoke("modules.training.listGroupsUsingRoutine", { id: routineId }, { signal }),
      ),
  });

/** Whether users see `routines` as a group, and why not. */
export const standingOf = (
  { isRetired }: { isRetired: boolean },
  routines: readonly GroupRoutine[],
) =>
  groupStanding(
    { isRetired },
    routines.map((routine) => ({ ...routine, isRetired: routine.retiredAt !== null })),
  );
export type Standing = ReturnType<typeof standingOf>;
