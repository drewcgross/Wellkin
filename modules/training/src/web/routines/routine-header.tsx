import { useText } from "@wellkin/core/web";
import { Activity, Check, CircleAlert, Clock, Info, type LucideIcon } from "lucide-react";
import type { ReactNode, RefObject } from "react";
import { EquipmentStatus } from "../../routine/routine-equipment.ts";
import type { Available } from "../equipment-query.ts";
import { FavouriteStar } from "../favourite-toggle.tsx";
import { useTrainingText } from "../training-text.ts";
import { activitiesText } from "../names-text.ts";
import { BarbellIcon } from "./barbell-icon.ts";
import { RoutineActions } from "./routine-actions.tsx";
import { useRoutineScope } from "./routine-scope.tsx";
import type { Made } from "./make-copy.tsx";
import type { Routine } from "./routines-query.ts";
import { shownStatus, STATUS_TEXT } from "./summary-text.ts";
import { timeText } from "./time-text.ts";

/**
 * What a routine is: its name with its favourite star, whose it is and its level, what it's for, and what it
 * holds and needs, with what can be done with it. A retired one says so. Where its muscles and
 * equipment come after the steps, it leads to them. In the Training catalogue every routine is
 * Wellkin's, so whose it is isn't said, and it has no star.
 */
export function RoutineHeader({
  routine,
  headingRef,
  available,
  support,
  onCopied,
  onFocusLeft,
  partOf,
}: {
  routine: Routine;
  headingRef: RefObject<HTMLHeadingElement | null>;
  available: Available | undefined;
  /** The routine's muscles and equipment. */
  support: RefObject<HTMLElement | null>;
  onCopied: (made: Made) => void;
  onFocusLeft: () => void;
  /** Links to the groups of routines it is in, under whose it is. */
  partOf: ReactNode;
}) {
  const say = useTrainingText();
  const text = useText();
  const { system } = useRoutineScope();
  const { origin, level, description, activityCategories, exerciseCount } = routine;
  const byline = [
    ...(system
      ? []
      : [
          say({
            key:
              origin === "private"
                ? "modules.training.routines.private"
                : "modules.training.routines.system",
          }),
        ]),
    ...(level === null ? [] : [say({ key: `modules.training.routines.level.${level}` })]),
  ];
  const status = shownStatus(routine.equipment, available);
  const settled = status === EquipmentStatus.Fits || status === EquipmentStatus.NoEquipment;
  return (
    <header className="border-border flex flex-col gap-3 border-b pb-3 sm:pb-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-1">
            {/* Takes focus when the routine opens from the list, whose link had it. */}
            <h2
              id="routine-name"
              ref={headingRef}
              tabIndex={-1}
              className="min-w-0 text-3xl break-words outline-none"
            >
              {routine.name}
            </h2>
            {!system && <FavouriteStar kind="routine" item={routine} />}
          </div>
          {byline.length > 0 && <p className="text-text-muted">{byline.join(" · ")}</p>}
          {partOf}
        </div>
        <RoutineActions routine={routine} onCopied={onCopied} onFocusLeft={onFocusLeft} />
      </div>
      {description !== null && (
        <p className="max-w-[65ch] text-lg break-words whitespace-pre-line">{description}</p>
      )}
      {routine.retiredAt !== null && (
        <p className="flex gap-2">
          <Info aria-hidden className="mt-0.5 size-5 shrink-0" />
          {say({
            key: system
              ? "modules.training.administration.routines.retiredNote"
              : origin === "private"
                ? "modules.training.routines.retiredNote"
                : "modules.training.routines.retiredNote.system",
          })}
        </p>
      )}
      {exerciseCount > 0 && (
        <ul className="text-text-muted flex flex-wrap gap-x-5 gap-y-1">
          {activityCategories.length > 0 && (
            <Fact icon={Activity}>{activitiesText(activityCategories)}</Fact>
          )}
          <Fact icon={BarbellIcon}>
            {say({
              key: "modules.training.routines.exercises",
              values: { count: exerciseCount },
            })}
          </Fact>
          <Fact icon={Clock}>{timeText(routine.time, { text })}</Fact>
          {status !== null && (
            <Fact
              icon={settled ? Check : Info}
              className={settled ? "text-primary" : "text-text font-semibold"}
            >
              {say(STATUS_TEXT[status])}
            </Fact>
          )}
          {routine.hasRetiredExercise && (
            <Fact icon={CircleAlert} className="text-text">
              {say({ key: "modules.training.routines.includesRetired" })}
            </Fact>
          )}
        </ul>
      )}
      {exerciseCount > 0 && (
        <button
          type="button"
          className="text-primary hover:text-primary-hover mb-2 min-h-6 self-start rounded-md font-semibold xl:hidden"
          onClick={() => {
            support.current?.scrollIntoView({ block: "start" });
            support.current?.focus({ preventScroll: true });
          }}
        >
          {say({ key: "modules.training.routines.support" })}
        </button>
      )}
    </header>
  );
}

function Fact({
  icon: Icon,
  className = "",
  children,
}: {
  icon: LucideIcon;
  className?: string;
  children: string;
}) {
  return (
    <li className={`inline-flex items-center gap-1.5 ${className}`}>
      <Icon aria-hidden className="size-4.5 shrink-0" />
      <span>{children}</span>
    </li>
  );
}
