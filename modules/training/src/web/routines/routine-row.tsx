import { Link } from "react-router";
import { useTrainingText } from "../training-text.ts";
import { ROUTINE_LINK } from "./list-place.ts";
import { activitiesText } from "./activities-text.ts";
import { WholeWords } from "./step-parts.tsx";
import type { RoutineSummary } from "./routines-query.ts";
import type { ViewLink } from "./routines-view.ts";

/**
 * A routine in the list: its name, which opens it from anywhere on the row; its activities when it
 * has several; its level; and what marks it, Yours unless the whole list is the user's.
 */
export function RoutineRow({
  routine,
  link,
  markYours,
}: {
  routine: RoutineSummary;
  link: ViewLink;
  markYours: boolean;
}) {
  const say = useTrainingText();
  const marks = [
    ...(markYours && routine.origin === "private"
      ? [say({ key: "modules.training.catalogue.yours" })]
      : []),
    ...(routine.ready ? [] : [say({ key: "modules.training.routines.notReady" })]),
  ];
  return (
    <li className="hover:bg-accent-surface/50 active:bg-selected border-border relative grid items-center gap-x-4 rounded-xl p-2 sm:grid-cols-[minmax(0,1fr)_--spacing(31)] sm:rounded-none sm:border-t sm:py-2.5 sm:pr-0">
      <div className="flex min-w-0 flex-col">
        <Link
          {...link}
          {...{ [ROUTINE_LINK]: routine.id }}
          className="text-text-strong focus-visible:after:outline-focus font-semibold break-words no-underline after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2"
        >
          <WholeWords>{routine.name}</WholeWords>
        </Link>
        {routine.activityCategories.length > 1 && (
          <span className="text-text-muted text-sm/[1.5]">
            {activitiesText(routine.activityCategories)}
          </span>
        )}
      </div>
      {routine.level !== null && (
        <span className="text-text-muted text-sm/[1.5] sm:col-start-2 sm:row-span-2">
          {say({ key: `modules.training.routines.level.${routine.level}` })}
        </span>
      )}
      {marks.length > 0 && (
        <span className="text-text-muted text-sm/[1.5] font-semibold sm:col-start-1 sm:row-start-2">
          {marks.join(" · ")}
        </span>
      )}
    </li>
  );
}
