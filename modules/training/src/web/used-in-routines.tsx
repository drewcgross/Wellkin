import { queryOptions, useQuery } from "@tanstack/react-query";
import { useClient, valueOf, type WellkinClient } from "@wellkin/client";
import { ADMINISTRATION_ROUTINES_PATH } from "./administration/paths.ts";
import { ROUTINES_USING_KEY } from "./routine-keys.ts";
import type { TrainingText } from "./training-text.ts";
import { UsedInConfirmation, UsedInSection } from "./used-in.tsx";

// The system routines that use a system exercise, for administrators. Private ones are never
// asked for, not even how many there are.

const routinesUsingQuery = (client: WellkinClient, id: string) =>
  queryOptions({
    queryKey: [...ROUTINES_USING_KEY, id],
    queryFn: ({ signal }) =>
      valueOf(client.invoke("modules.training.listRoutinesUsingExercise", { id }, { signal })),
  });

export const useRoutinesUsing = (id: string, enabled: boolean) =>
  useQuery({ ...routinesUsingQuery(useClient(), id), enabled });
type RoutinesUsing = ReturnType<typeof useRoutinesUsing>;

/** Each leads to its administration page, and says whether it uses an older meaning. */
const ROUTINES = {
  title: { key: "modules.training.administration.usedIn" } satisfies TrainingText,
  failed: { key: "modules.training.administration.usedIn.loadFailed" } satisfies TrainingText,
  pathOf: (id: string) => `${ADMINISTRATION_ROUTINES_PATH}/${id}`,
  noteOf: ({ hasOlderMeaning }: { hasOlderMeaning: boolean }): TrainingText | null =>
    hasOlderMeaning ? { key: "modules.training.administration.usedIn.olderMeaning" } : null,
};

/** The section of a system exercise's page. */
export function UsedInRoutines({ exerciseId }: { exerciseId: string }) {
  return (
    <UsedInSection
      query={useRoutinesUsing(exerciseId, true)}
      none={{ key: "modules.training.administration.usedIn.none" }}
      {...ROUTINES}
    />
  );
}

/** In the confirmation to retire the exercise. */
export const RetiredFromRoutines = ({ query }: { query: RoutinesUsing }) => (
  <UsedInConfirmation query={query} {...ROUTINES} />
);
