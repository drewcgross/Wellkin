import { useQuery } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import { Button, DelayedSpinner, useText } from "@wellkin/core/web";
import { CircleAlert } from "lucide-react";
import { useId } from "react";
import { ADMINISTRATION_ROUTINE_GROUPS_PATH } from "./administration/paths.ts";
import { groupsUsingQuery } from "./administration/routine-groups/groups-query.ts";
import { LineLink } from "./line-link.tsx";
import { useTrainingText } from "./training-text.ts";

// The groups a system routine is in, for administrators: what changing the routine does to them.

/** Read while `enabled`: a confirmation asks only once it is opened. */
export const useGroupsUsing = (id: string, enabled: boolean) =>
  useQuery({ ...groupsUsingQuery(useClient(), id), enabled });
type GroupsUsing = ReturnType<typeof useGroupsUsing>;

/** The section of a system routine's page: always there, so being in none is said too. */
export function InRoutineGroups({ routineId }: { routineId: string }) {
  const say = useTrainingText();
  const id = useId();
  const query = useGroupsUsing(routineId, true);
  return (
    <section aria-labelledby={id} className="mt-4 flex max-w-prose flex-col gap-2">
      <h3 id={id} className="text-xl">
        {say({ key: "modules.training.administration.inGroups" })}
      </h3>
      {!query.isSuccess ? (
        <NotLoaded query={query} />
      ) : query.data.items.length === 0 ? (
        <p className="text-text-muted">
          {say({ key: "modules.training.administration.inGroups.none" })}
        </p>
      ) : (
        <GroupLinks groups={query.data.items} labelledBy={id} />
      )}
    </section>
  );
}

/** In the confirmation to retire the routine: its groups, and which users would lose with it. */
export function RetiredFromGroups({ query }: { query: GroupsUsing }) {
  const say = useTrainingText();
  const id = useId();
  if (!query.isSuccess) return <NotLoaded query={query} />;
  if (query.data.items.length === 0) return null;
  return (
    <div className="flex min-h-0 flex-col gap-1">
      <p id={id} className="font-semibold">
        {say({ key: "modules.training.administration.inGroups" })}
      </p>
      <div className={SCROLLED}>
        <GroupLinks groups={query.data.items} labelledBy={id} isRetiring />
      </div>
    </div>
  );
}

/** In the warning that saving hides the routine: the groups users see now, which it hides too. */
export function GroupsHiddenToo({ query }: { query: GroupsUsing }) {
  const say = useTrainingText();
  const id = useId();
  if (!query.isSuccess) return <NotLoaded query={query} />;
  const hidden = query.data.items.filter((group) => group.visible);
  if (hidden.length === 0) return null;
  return (
    <div className="flex min-h-0 flex-col gap-1">
      <p id={id}>{say({ key: "modules.training.administration.inGroups.hiddenToo" })}</p>
      <ul aria-labelledby={id} className={`${SCROLLED} list-inside list-disc`}>
        {hidden.map((group) => (
          <li key={group.id} className="break-words">
            {group.name}
          </li>
        ))}
      </ul>
    </div>
  );
}

// However many there are, the confirmation's actions stay in reach. The padding leaves room for a
// link's focus ring.
const SCROLLED = "-mx-1 max-h-[40dvh] overflow-y-auto px-1";

function NotLoaded({ query }: { query: GroupsUsing }) {
  const say = useTrainingText();
  const text = useText();
  if (!query.isError) return <DelayedSpinner className="min-h-12" />;
  return (
    <div role="alert" className="flex flex-col items-start gap-2">
      <p className="flex items-start gap-2">
        <CircleAlert aria-hidden className="text-error mt-0.5 size-5 shrink-0" />
        {say({ key: "modules.training.administration.inGroups.loadFailed" })}
      </p>
      <Button variant="secondary" onClick={() => void query.refetch()}>
        {text({ key: "core.actions.tryAgain" })}
      </Button>
    </div>
  );
}

function GroupLinks({
  groups,
  labelledBy,
  isRetiring = false,
}: {
  groups: NonNullable<GroupsUsing["data"]>["items"];
  labelledBy: string;
  /** Says which users would lose if the routine were retired. */
  isRetiring?: boolean;
}) {
  const say = useTrainingText();
  return (
    <ul aria-labelledby={labelledBy} className="flex flex-col gap-5 py-2.5">
      {groups.map(({ id, name, hiddenIfRetired }) => (
        <li key={id}>
          <LineLink to={`${ADMINISTRATION_ROUTINE_GROUPS_PATH}/${id}`}>{name}</LineLink>
          {isRetiring && hiddenIfRetired && (
            <p className="text-text-muted text-sm">
              {say({ key: "modules.training.administration.inGroups.willHide" })}
            </p>
          )}
        </li>
      ))}
    </ul>
  );
}
