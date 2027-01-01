import { useId } from "react";
import { Link } from "react-router";
import { useTrainingText } from "../training-text.ts";
import type { RoutineGroupItem } from "./routines-query.ts";
import type { RoutinesView, ViewLink } from "./routines-view.ts";

// How a routine's page stands to the groups of routines it is in.

/** The routines of the group this one was opened from, in its order, each a link to its page. */
export function InThisGroup({
  current,
  group,
  linkTo,
}: {
  /** The id of the routine open. */
  current: string;
  group: RoutineGroupItem;
  linkTo: RoutinesView["linkTo"];
}) {
  const say = useTrainingText();
  const labelId = useId();
  const order = group.routines.map(({ id }) => id);
  return (
    <nav aria-labelledby={labelId} className="flex flex-wrap items-center gap-2 pb-3">
      <span id={labelId} className="text-text-muted text-sm">
        {say({ key: "modules.training.routineGroups.inThis" })}
      </span>
      <ul className="contents">
        {group.routines.map(({ id, name }) => (
          <li key={id} className="min-w-0">
            <Link
              {...linkTo(id, order, group.id)}
              aria-current={id === current ? "page" : undefined}
              className="border-border-strong text-text hover:bg-accent-surface active:bg-selected aria-[current=page]:border-primary aria-[current=page]:bg-accent-surface aria-[current=page]:text-text-strong inline-flex min-h-11 items-center rounded-full border px-3 text-sm break-words no-underline aria-[current=page]:font-semibold pointer-fine:min-h-8"
            >
              {name}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Links to the groups a routine is in, but for the one it was opened from. */
export function PartOfGroups({
  groups,
  linkTo,
  onOpen,
}: {
  groups: readonly RoutineGroupItem[];
  linkTo: (id: string) => ViewLink;
  /** A group is being opened: its page starts at its top. */
  onOpen: () => void;
}) {
  const say = useTrainingText();
  return groups.map(({ id, name }) => (
    <p key={id} className="flex items-baseline">
      <span className="text-text-muted shrink-0">
        {say({ key: "modules.training.routineGroups.partOf" })}
      </span>
      <Link
        {...linkTo(id)}
        className="text-primary hover:text-primary-hover -mr-2 flex min-h-11 min-w-0 items-center px-1 font-semibold no-underline hover:underline focus-visible:-outline-offset-4"
        onClick={onOpen}
      >
        {/* oxlint-disable-next-line wellkin/fixed-control-label -- the link's text is the name of the group it opens */}
        <span className="min-w-0 break-words">{name}</span>
      </Link>
    </p>
  ));
}
