import { useText } from "@wellkin/core/web";
import { ChevronRight } from "lucide-react";
import { useId, useState } from "react";
import { Link } from "react-router";
import { EquipmentStatus } from "../../routine/routine-equipment.ts";
import type { Available } from "../equipment-query.ts";
import { FavouriteStar } from "../favourite-toggle.tsx";
import { MuscleThumbnail } from "../muscle-figure.tsx";
import { useTrainingText } from "../training-text.ts";
import { activitiesText } from "./activities-text.ts";
import { ROUTINE_LINK } from "./list-place.ts";
import { type ChosenMuscles, involvementIn } from "./routine-muscle-filter.ts";
import type { RoutineSummary } from "./routines-query.ts";
import type { ViewLink } from "./routines-view.ts";
import { WholeWords } from "./step-parts.tsx";
import {
  avoidedLine,
  equipmentDetail,
  musclesLine,
  shownStatus,
  STATUS_TEXT,
  workedLine,
} from "./summary-text.ts";
import { timeText } from "./time-text.ts";
import { useNarrowPage } from "./use-narrow-page.ts";

/**
 * A routine in the list: its name, which opens it from anywhere on the row; its activities when it
 * has several; its muscles, and what it does with those the user chose; its time, level and
 * equipment; what marks it, Yours unless the whole list is the user's; and its favourite star. A
 * routine without exercises has only its name, marks and star.
 */
export function RoutineRow({
  routine,
  link,
  markYours,
  available,
  chosen,
}: {
  routine: RoutineSummary;
  link: ViewLink;
  markYours: boolean;
  available: Available | undefined;
  /** The muscles the user chose to work and to avoid. */
  chosen: ChosenMuscles;
}) {
  const say = useTrainingText();
  const text = useText();
  const narrow = useNarrowPage();
  const nameId = useId();
  const hasExercises = routine.exerciseCount > 0;
  const time = hasExercises ? timeText(routine.time, { text }) : null;
  const level =
    routine.level === null
      ? null
      : say({ key: `modules.training.routines.level.${routine.level}` });
  const marks = [
    ...(markYours && routine.origin === "private"
      ? [say({ key: "modules.training.catalogue.yours" })]
      : []),
    ...(routine.hasRetiredExercise
      ? [say({ key: "modules.training.routines.includesRetired" })]
      : []),
    ...(routine.retiredAt === null ? [] : [say({ key: "modules.training.detail.retired" })]),
    ...(routine.ready ? [] : [say({ key: "modules.training.routines.notReady" })]),
  ];
  const primary = routine.muscles.primary.map(({ id }) => id);
  const sought = involvementIn(routine.muscles, chosen.work).secondary;
  const worked = workedLine(routine.muscles, chosen.work, say);
  const avoided = avoidedLine(routine.muscles, chosen.avoid, say);
  const status = hasExercises ? shownStatus(routine.equipment, available) : null;
  return (
    <li className="hover:bg-accent-surface/50 active:bg-selected border-border relative flex items-center gap-x-3 rounded-xl py-2 pl-2 sm:grid sm:grid-cols-[--spacing(18.5)_minmax(0,1fr)_--spacing(52)_--spacing(11)] sm:gap-x-4 sm:rounded-none sm:border-t sm:py-2.5 xl:grid-cols-[--spacing(18.5)_minmax(0,1fr)_--spacing(31)_--spacing(53.5)_--spacing(11)]">
      {/* The column stays without a figure, so the names line up. */}
      <span className="inline-flex w-18.5 shrink-0 @max-[327px]:hidden">
        {primary.length + sought.length > 0 && (
          <MuscleThumbnail primary={primary} sought={sought} />
        )}
      </span>
      <div className="flex min-w-0 flex-1 flex-col">
        <Link
          {...link}
          {...{ [ROUTINE_LINK]: routine.id }}
          id={nameId}
          className="text-text-strong focus-visible:after:outline-focus font-semibold break-words no-underline after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2"
        >
          <WholeWords>{routine.name}</WholeWords>
        </Link>
        {routine.activityCategories.length > 1 && (
          <span className="text-text-muted text-sm/[1.5]">
            {activitiesText(routine.activityCategories)}
          </span>
        )}
        {hasExercises && (
          <span className="text-sm/[1.5]">{musclesLine(routine.muscles, narrow ? 3 : 4, say)}</span>
        )}
        {worked !== null && (
          <span className="text-primary text-sm/[1.5] font-semibold">{worked}</span>
        )}
        {avoided !== null && <span className="text-sm/[1.5] font-semibold">{avoided}</span>}
        {narrow && (time !== null || level !== null) && (
          <span className="text-text-muted text-sm/[1.5]">
            {[time, level].filter((part) => part !== null).join(" · ")}
          </span>
        )}
        {narrow && status !== null && (
          <span className="text-text-muted text-sm/[1.5]">{say(STATUS_TEXT[status])}</span>
        )}
        {marks.length > 0 && (
          <span className="text-text-muted text-sm/[1.5] font-semibold">{marks.join(" · ")}</span>
        )}
      </div>
      {!narrow && (
        <div className="flex min-w-0 flex-col text-sm/[1.5] xl:contents">
          <div className="flex min-w-0 flex-col">
            {time !== null && <span className="text-base">{time}</span>}
            {level !== null && <span className="text-text-muted">{level}</span>}
          </div>
          {status !== null && available !== undefined && status !== EquipmentStatus.NoEquipment ? (
            <EquipmentDisclosure
              status={status}
              detail={equipmentDetail(routine.equipment, available, say)}
              nameId={nameId}
            />
          ) : (
            status !== null && <span>{say(STATUS_TEXT[status])}</span>
          )}
        </div>
      )}
      {/* In the last column, whatever the row leaves out. Above the name's link, which covers it. */}
      <span className="relative z-1 -col-end-1 inline-flex">
        <FavouriteStar kind="routine" item={routine} />
      </span>
    </li>
  );
}

/** The equipment status, which opens to what is missing and what the routine needs. */
function EquipmentDisclosure({
  status,
  detail: { missing, rest },
  nameId,
}: {
  status: EquipmentStatus;
  detail: ReturnType<typeof equipmentDetail>;
  /** The routine's name, which tells one row's button from another's. */
  nameId: string;
}) {
  const say = useTrainingText();
  const [open, setOpen] = useState(false);
  return (
    <div className="min-w-0">
      <button
        type="button"
        aria-expanded={open}
        aria-describedby={nameId}
        // Above the name's link, which covers the row.
        className="text-text hover:text-primary relative z-1 inline-flex min-h-8 items-center gap-1 rounded-md text-left hover:underline hover:underline-offset-3"
        onClick={() => setOpen(!open)}
      >
        {say(STATUS_TEXT[status])}
        <ChevronRight aria-hidden className={`size-3.5 shrink-0 ${open ? "rotate-90" : ""}`} />
      </button>
      {open && (
        <div className="pt-1">
          {missing !== null && <p className="font-semibold">{missing}</p>}
          {rest !== "" && <p className="text-text-muted">{rest}</p>}
        </div>
      )}
    </div>
  );
}
