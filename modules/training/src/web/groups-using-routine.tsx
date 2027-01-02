import { useQuery } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import { ADMINISTRATION_ROUTINE_GROUPS_PATH } from "./administration/paths.ts";
import { groupsUsingQuery } from "./administration/routine-groups/groups-query.ts";
import type { TrainingText } from "./training-text.ts";
import { NamesInConfirmation, UsedInConfirmation, UsedInSection } from "./used-in.tsx";

// The groups a system routine is in, for administrators: what changing the routine does to them.

/** Read while `enabled`: a confirmation asks only once it is opened. */
export const useGroupsUsing = (id: string, enabled: boolean) =>
  useQuery({ ...groupsUsingQuery(useClient(), id), enabled });
type GroupsUsing = ReturnType<typeof useGroupsUsing>;

const FAILED: TrainingText = { key: "modules.training.administration.inGroups.loadFailed" };
const GROUPS = {
  title: { key: "modules.training.administration.inGroups" } satisfies TrainingText,
  failed: FAILED,
  pathOf: (id: string) => `${ADMINISTRATION_ROUTINE_GROUPS_PATH}/${id}`,
};

/** The section of a system routine's page. */
export function InRoutineGroups({ routineId }: { routineId: string }) {
  return (
    <UsedInSection
      query={useGroupsUsing(routineId, true)}
      none={{ key: "modules.training.administration.inGroups.none" }}
      className="mt-4"
      {...GROUPS}
    />
  );
}

/** In the confirmation to retire the routine: its groups, and which users would lose with it. */
export const RetiredFromGroups = ({ query }: { query: GroupsUsing }) => (
  <UsedInConfirmation
    query={query}
    {...GROUPS}
    noteOf={({ hiddenIfRetired }) =>
      hiddenIfRetired ? { key: "modules.training.administration.inGroups.willHide" } : null
    }
  />
);

/** In the warning that saving hides the routine: the groups users see now, which it hides too. */
export const GroupsHiddenToo = ({ query }: { query: GroupsUsing }) => (
  <NamesInConfirmation
    query={query}
    title={{ key: "modules.training.administration.inGroups.hiddenToo" }}
    failed={FAILED}
    only={({ visible }) => visible}
  />
);
