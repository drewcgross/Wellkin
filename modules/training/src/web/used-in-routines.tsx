import { queryOptions, useQuery } from "@tanstack/react-query";
import { useClient, valueOf, type WellkinClient } from "@wellkin/client";
import { Button, DelayedSpinner, useText } from "@wellkin/core/web";
import { CircleAlert } from "lucide-react";
import { useId } from "react";
import { ADMINISTRATION_ROUTINES_PATH } from "./administration/paths.ts";
import { ROUTINES_USING_KEY } from "./routine-keys.ts";
import { LineLink } from "./line-link.tsx";
import { useTrainingText } from "./training-text.ts";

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

/** The section of a system exercise's page: always there, so none using it is said too. */
export function UsedInRoutines({ exerciseId }: { exerciseId: string }) {
  const say = useTrainingText();
  const id = useId();
  const query = useRoutinesUsing(exerciseId, true);
  return (
    <section aria-labelledby={id} className="flex max-w-prose flex-col gap-2">
      <h3 id={id} className="text-xl">
        {say({ key: "modules.training.administration.usedIn" })}
      </h3>
      {query.data?.items.length === 0 ? (
        <p className="text-text-muted">
          {say({ key: "modules.training.administration.usedIn.none" })}
        </p>
      ) : (
        <RoutineLinks query={query} labelledBy={id} />
      )}
    </section>
  );
}

/** The same in the confirmation to retire the exercise: nothing when none use it. */
export function UsedInConfirmation({ query }: { query: RoutinesUsing }) {
  const say = useTrainingText();
  const id = useId();
  if (query.data?.items.length === 0) return null;
  return (
    <div className="flex min-h-0 flex-col gap-1">
      {query.data && (
        <p id={id} className="font-semibold">
          {say({ key: "modules.training.administration.usedIn" })}
        </p>
      )}
      {/* However many there are, the confirmation's actions stay in reach. The padding leaves room
          for a link's focus ring. */}
      <div className="-mx-1 max-h-[40dvh] overflow-y-auto px-1">
        <RoutineLinks query={query} labelledBy={id} />
      </div>
    </div>
  );
}

/** Each routine, leading to its administration page, and whether it uses an older meaning. */
function RoutineLinks({ query, labelledBy }: { query: RoutinesUsing; labelledBy: string }) {
  const say = useTrainingText();
  const text = useText();
  if (query.isError) {
    return (
      <div role="alert" className="flex flex-wrap items-center gap-3">
        <CircleAlert aria-hidden className="text-error size-5" />
        <span>{say({ key: "modules.training.administration.usedIn.loadFailed" })}</span>
        <Button variant="secondary" onClick={() => void query.refetch()}>
          {text({ key: "core.actions.tryAgain" })}
        </Button>
      </div>
    );
  }
  if (!query.isSuccess) return <DelayedSpinner className="min-h-12" />;
  return (
    <ul aria-labelledby={labelledBy} className="flex flex-col gap-5 py-2.5">
      {query.data.items.map(({ id, name, hasOlderMeaning }) => (
        <li key={id}>
          <LineLink to={`${ADMINISTRATION_ROUTINES_PATH}/${id}`}>{name}</LineLink>
          {hasOlderMeaning && (
            <p className="text-text-muted text-sm">
              {say({ key: "modules.training.administration.usedIn.olderMeaning" })}
            </p>
          )}
        </li>
      ))}
    </ul>
  );
}
