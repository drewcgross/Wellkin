import { useQuery } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import { ErrorCode, type UnitSystem } from "@wellkin/core";
import { isFailure } from "../is-failure.ts";
import { BackLink, PageLoad, type PageQuery, TextLink, useText } from "@wellkin/core/web";
import { Check, X } from "lucide-react";
import { type ReactNode, type RefObject, useEffect, useRef } from "react";
import { InRoutineGroups } from "../groups-using-routine.tsx";
import { type TrainingText, useTrainingText } from "../training-text.ts";
import { InThisGroup, PartOfGroups } from "./in-group.tsx";
import { focusIsLost, scrollerOf } from "./list-place.ts";
import { copiedText, type Made } from "./make-copy.tsx";
import { RoutineHeader } from "./routine-header.tsx";
import { NextRoutine, RoutinePaging, usePlaceInResults } from "./routine-paging.tsx";
import { useRoutineScope } from "./routine-scope.tsx";
import { RoutineSteps } from "./routine-steps.tsx";
import { RoutineSupport, RoutineTags } from "./routine-support.tsx";
import {
  prefsQuery,
  type Routine,
  type RoutineGroupItem,
  routineQuery,
  type RoutineSummary,
} from "./routines-query.ts";
import { backToList, type RoutinesView } from "./routines-view.ts";
import { useEquipmentBeside } from "./use-own-marks.ts";

/**
 * A routine on its own page: the way back to the list as it was left, previous and next through
 * the results it was opened from, its header and its steps in order. Opened in a group of routines,
 * the way back is the group, and the group's own order takes the results' place. One the user can't
 * see, or that is gone, reads as not available. The way back and the paging stay while the next routine
 * loads, so moving through the results never loses the user's place.
 */
export function RoutinePage({
  id,
  view,
  routines,
  groups,
  onOpenGroup,
  arrived,
  newCopy,
  onCopied,
  onCopySeen,
  heading,
  onFocusLeft,
  onFindRoutines,
  onFindByMuscle,
}: {
  id: string;
  view: RoutinesView;
  /** Every routine the user can list; empty until they have loaded. */
  routines: readonly RoutineSummary[];
  /** The groups of routines the user can see. */
  groups: {
    data: { items: RoutineGroupItem[] } | undefined;
    isPending: boolean;
  };
  /** A group the routine is in is being opened. */
  onOpenGroup: () => void;
  arrived: boolean;
  /** The user has just made it as a copy of another: whether by an earlier try, else null. */
  newCopy: Pick<Made, "isEarlier"> | null;
  onCopied: (made: Made) => void;
  /** The user has read that it is a copy. */
  onCopySeen: () => void;
  /** The routine's name, which takes focus when what had it goes. */
  heading: RefObject<HTMLHeadingElement | null>;
  /** Moves focus to whatever stands for the page the user is on by then. */
  onFocusLeft: () => void;
  /** A way from the routine to other routines was chosen: the list opens afresh. */
  onFindRoutines: () => void;
  /** The same, to the routines by muscle. */
  onFindByMuscle: () => void;
}) {
  const { system, changes } = useRoutineScope();
  const client = useClient();
  const routine = useQuery(routineQuery(client, id));
  const prefs = useQuery(prefsQuery(client));
  // The groups the user sees it in. Only one opened in a group waits for them, and only until
  // they fail: any other routine opens, and comes to say which it is part of.
  const isIn = groups.data?.items.filter((group) => group.routines.some((one) => one.id === id));
  const inGroup = isIn?.find((group) => group.id === view.group);
  const isGroupPending = view.group !== null && !system && groups.isPending;
  const place = usePlaceInResults(
    id,
    inGroup === undefined
      ? view
      : {
          results: inGroup.routines.map((one) => one.id),
          linkTo: (other, results) => view.linkTo(other, results, inGroup.id),
        },
    routines,
  );
  // The Training catalogue never opens a private routine, not even the administrator's own.
  const isElsewhere = system && routine.data !== undefined && !changes(routine.data);
  if (isElsewhere || isFailure(routine.error, ErrorCode.NotFound)) {
    return <NotAvailable view={view} />;
  }
  const page: PageQuery<{ routine: Routine; unitSystem: UnitSystem }> = {
    ...(routine.isSuccess && prefs.isSuccess && !isGroupPending
      ? {
          status: "success",
          data: { routine: routine.data, unitSystem: prefs.data.unitSystem },
        }
      : { status: routine.isError || prefs.isError ? "error" : "pending" }),
    refetch: () => Promise.all([routine.refetch(), prefs.refetch()]),
  };
  return (
    <div className="@container max-w-280">
      <div className="flex flex-wrap items-center justify-between gap-x-2 max-sm:mb-3">
        {!isGroupPending && (
          <>
            <BackLink
              back={
                inGroup === undefined
                  ? backToList(view)
                  : {
                      ...view.linkToGroup(inGroup.id),
                      label: {
                        key: "modules.training.routineGroups.name",
                        values: { group: inGroup.name },
                      } satisfies TrainingText,
                    }
              }
              className={inGroup === undefined ? "whitespace-nowrap" : "min-w-0 break-words"}
            />
            <RoutinePaging place={place} />
          </>
        )}
      </div>
      {inGroup !== undefined && <InThisGroup current={id} group={inGroup} linkTo={view.linkTo} />}
      {/* Always here, so that what it comes to say is announced. */}
      <div role="status">
        {newCopy !== null && (
          <CopiedNotice
            text={copiedText(newCopy.isEarlier)}
            onDismiss={() => {
              heading.current?.focus({ preventScroll: true });
              onCopySeen();
            }}
          />
        )}
      </div>
      <PageLoad query={page}>
        {(loaded) => (
          <Opened
            key={id}
            heading={heading}
            onFocusLeft={onFocusLeft}
            arrived={arrived}
            onCopied={onCopied}
            onFindRoutines={onFindRoutines}
            onFindByMuscle={onFindByMuscle}
            partOf={
              isIn !== undefined && (
                <PartOfGroups
                  groups={isIn.filter((group) => group !== inGroup)}
                  linkTo={view.linkToGroup}
                  onOpen={onOpenGroup}
                />
              )
            }
            {...loaded}
          >
            <NextRoutine place={place} />
          </Opened>
        )}
      </PageLoad>
    </div>
  );
}

/** Over a copy just made: that it is one, and how it stands to its original. */
function CopiedNotice({ text: said, onDismiss }: { text: TrainingText; onDismiss: () => void }) {
  const say = useTrainingText();
  const text = useText();
  return (
    <div className="bg-accent-surface mb-3 flex items-center gap-2 rounded-xl py-2 ps-4 pe-2 max-sm:mb-6">
      <Check aria-hidden className="size-5 shrink-0" />
      <p className="flex-1">{say(said)}</p>
      <button
        type="button"
        aria-label={text({ key: "core.actions.dismiss" })}
        className="hover:bg-selected inline-flex size-11 shrink-0 items-center justify-center rounded-lg"
        onClick={onDismiss}
      >
        <X aria-hidden className="size-4" />
      </button>
    </div>
  );
}

function Opened({
  routine,
  unitSystem,
  heading,
  onFocusLeft,
  arrived,
  onCopied,
  onFindRoutines,
  onFindByMuscle,
  partOf,
  children,
}: {
  routine: Routine;
  unitSystem: UnitSystem;
  heading: RefObject<HTMLHeadingElement | null>;
  onFocusLeft: () => void;
  arrived: boolean;
  onCopied: (made: Made) => void;
  onFindRoutines: () => void;
  onFindByMuscle: () => void;
  /** Links to the groups it is in, but for the one it was opened in. */
  partOf: ReactNode;
  children: ReactNode;
}) {
  const support = useRef<HTMLElement>(null);
  const { system } = useRoutineScope();
  const available = useEquipmentBeside();
  // Nothing in the app moves to a new page's start, so a routine opened from the list does.
  useEffect(() => {
    if (!arrived || heading.current === null) return;
    const scroller = scrollerOf(heading.current);
    if (scroller) scroller.scrollTop = 0;
    if (focusIsLost()) heading.current.focus({ preventScroll: true });
  }, [arrived, heading]);
  // Retiring and restoring swap the actions, and the one that had focus goes.
  const { retiredAt } = routine;
  const before = useRef(retiredAt);
  useEffect(() => {
    if (before.current !== retiredAt && focusIsLost()) {
      heading.current?.focus({ preventScroll: true });
    }
    before.current = retiredAt;
  }, [retiredAt, heading]);
  return (
    <article aria-labelledby="routine-name" className="flex flex-col gap-3 sm:gap-4">
      <RoutineHeader
        routine={routine}
        headingRef={heading}
        available={available}
        support={support}
        onCopied={onCopied}
        onFocusLeft={onFocusLeft}
        partOf={partOf}
      />
      <div className="flex flex-col gap-3 sm:gap-4 xl:flex-row xl:items-start xl:gap-6">
        <RoutineSteps routine={routine} unitSystem={unitSystem} available={available} />
        {routine.exerciseCount > 0 ? (
          <RoutineSupport
            ref={support}
            routine={routine}
            available={available}
            onFindRoutines={onFindRoutines}
            onFindByMuscle={onFindByMuscle}
          />
        ) : (
          !system && <RoutineTags id={routine.id} />
        )}
      </div>
      {system && <InRoutineGroups routineId={routine.id} />}
      {children}
    </article>
  );
}

/** In place of a routine that isn't the user's to see, or no longer exists: which isn't said. */
function NotAvailable({ view }: { view: RoutinesView }) {
  const say = useTrainingText();
  return (
    <div className="flex flex-col items-start gap-1">
      <h2 className="text-2xl">{say({ key: "modules.training.routines.missing" })}</h2>
      <p className="text-text-muted">{say({ key: "modules.training.routines.missing.about" })}</p>
      <TextLink {...view.list}>{say({ key: "modules.training.routines.missing.seeAll" })}</TextLink>
    </div>
  );
}
