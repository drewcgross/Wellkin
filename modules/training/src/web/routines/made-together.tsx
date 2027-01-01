import { useText } from "@wellkin/core/web";
import { ChevronRight } from "lucide-react";
import { useId } from "react";
import { Link } from "react-router";
import { useTrainingText } from "../training-text.ts";
import { GroupFigures } from "./group-figures.tsx";
import { groupFacts, groupTimeText } from "./group-text.ts";
import { ROUTINE_LINK } from "./list-place.ts";
import type { RoutineGroupItem } from "./routines-query.ts";
import type { ViewLink } from "./routines-view.ts";
import { useNarrowPage, useOneColumn } from "./use-narrow-page.ts";

// The explanation of its muscles isn't the group's link: over it, the card or row stays as it is.
const POINTED_AT =
  "hover:[&:not(:has([data-explanation]:hover))]:bg-accent-surface/50 [&:active:not(:has([data-explanation]:active))]:bg-selected";

interface Opening {
  linkTo: (id: string) => ViewLink;
  /** A group is being opened: its page starts at its top. */
  onOpen: () => void;
}

/**
 * Wellkin's groups of routines above the routines themselves: cards where the page has room, rows
 * where it is one column, of words alone on a phone. Absent without any, as a user can't make one.
 */
export function MadeTogether({
  groups,
  ...opening
}: { groups: readonly RoutineGroupItem[] } & Opening) {
  const say = useTrainingText();
  const headingId = useId();
  const oneColumn = useOneColumn();
  if (groups.length === 0) return null;
  return (
    <section aria-labelledby={headingId} className="xl:mb-3">
      <h2 id={headingId} className="text-base max-xl:py-0.5 xl:text-lg">
        {say({ key: "modules.training.routineGroups" })}
      </h2>
      {!oneColumn && (
        <p className="text-text-muted mb-3 text-sm">
          {say({ key: "modules.training.routineGroups.about" })}
        </p>
      )}
      <ul className="xl:grid xl:grid-cols-3 xl:gap-3">
        {groups.map((group) => (
          <GroupItem key={group.id} group={group} isCard={!oneColumn} {...opening} />
        ))}
      </ul>
    </section>
  );
}

function GroupItem({
  group,
  isCard,
  linkTo,
  onOpen,
}: { group: RoutineGroupItem; isCard: boolean } & Opening) {
  const say = useTrainingText();
  const text = useText();
  const nameId = useId();
  const facts = groupFacts(group, say);
  const time = groupTimeText(group.routines, { say, text });
  const link = (
    <Link
      {...linkTo(group.id)}
      {...{ [ROUTINE_LINK]: group.id }}
      id={nameId}
      onClick={onOpen}
      className={`text-text-strong focus-visible:after:outline-focus break-words no-underline after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-2 ${isCard ? "font-heading text-lg/snug font-bold" : "font-semibold"}`}
    >
      {group.name}
    </Link>
  );
  const isPhone = useNarrowPage();
  const figures = isPhone ? null : <GroupFigures routines={group.routines} nameId={nameId} />;
  if (isCard) {
    return (
      <li
        className={`border-border hover:[&:not(:has([data-explanation]:hover))]:border-accent-border ${POINTED_AT} relative flex flex-col rounded-xl border p-4`}
      >
        {link}
        <span className="text-text-muted text-sm/[1.5]">{facts.join(" · ")}</span>
        <span className="text-text-muted text-sm/[1.5]">{time}</span>
        <div className="pt-3">{figures}</div>
      </li>
    );
  }
  return (
    <li className={`${POINTED_AT} relative flex items-center gap-3 rounded-xl p-2`}>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex flex-col">
          {link}
          <span className="text-text-muted text-sm/[1.5]">{[...facts, time].join(" · ")}</span>
        </div>
        {figures}
      </div>
      <ChevronRight aria-hidden className="size-5 shrink-0" />
    </li>
  );
}
