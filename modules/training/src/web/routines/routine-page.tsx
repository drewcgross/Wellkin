import { useQuery } from "@tanstack/react-query";
import { FailedResult, useClient } from "@wellkin/client";
import { ErrorCode, type UnitSystem } from "@wellkin/core";
import { BackLink, PageLoad, type PageQuery, TextLink } from "@wellkin/core/web";
import { useEffect, useRef } from "react";
import { useAvailableEquipment } from "../equipment-query.ts";
import { type TrainingText, useTrainingText } from "../training-text.ts";
import { focusIsLost, scrollerOf } from "./list-place.ts";
import { isNarrowed } from "./routine-filters.ts";
import { RoutineHeader } from "./routine-header.tsx";
import { NextRoutine, RoutinePaging, usePlaceInResults } from "./routine-paging.tsx";
import { RoutineSteps } from "./routine-steps.tsx";
import { RoutineSupport, RoutineTags } from "./routine-support.tsx";
import { prefsQuery, type Routine, routineQuery, type RoutineSummary } from "./routines-query.ts";
import type { RoutinesView } from "./routines-view.ts";

/**
 * A routine on its own page: the way back to the list as it was left, previous and next through
 * the results it was opened from, its header and its steps in order. One the user can't see, or
 * that is gone, reads as not available. The way back and the paging stay while the next routine
 * loads, so moving through the results never loses the user's place.
 */
export function RoutinePage({
  id,
  view,
  routines,
  arrived,
  onFindRoutines,
  onFindByMuscle,
}: {
  id: string;
  view: RoutinesView;
  /** Every routine the user can list; empty until they have loaded. */
  routines: readonly RoutineSummary[];
  arrived: boolean;
  /** A way from the routine to other routines was chosen: the list opens afresh. */
  onFindRoutines: () => void;
  /** The same, to the routines by muscle. */
  onFindByMuscle: () => void;
}) {
  const client = useClient();
  const routine = useQuery(routineQuery(client, id));
  const prefs = useQuery(prefsQuery(client));
  const place = usePlaceInResults(id, view, routines);
  if (routine.error instanceof FailedResult && routine.error.failure.code === ErrorCode.NotFound) {
    return <NotAvailable view={view} />;
  }
  const page: PageQuery<{ routine: Routine; unitSystem: UnitSystem }> = {
    ...(routine.isSuccess && prefs.isSuccess
      ? {
          status: "success",
          data: { routine: routine.data, unitSystem: prefs.data.unitSystem },
        }
      : { status: routine.isError || prefs.isError ? "error" : "pending" }),
    refetch: () => Promise.all([routine.refetch(), prefs.refetch()]),
  };
  const narrowed = view.search.trim() !== "" || view.show !== "all" || isNarrowed(view.filters);
  return (
    <div className="@container max-w-280">
      <div className="flex flex-wrap items-center justify-between gap-x-2 max-sm:mb-3">
        <BackLink
          back={{
            ...view.list,
            label: {
              key: narrowed
                ? "modules.training.routines.backToResults"
                : "modules.training.routines.backToList",
            } satisfies TrainingText,
          }}
          className="whitespace-nowrap"
        />
        <RoutinePaging place={place} />
      </div>
      <PageLoad query={page}>
        {(loaded) => (
          <Opened
            key={id}
            arrived={arrived}
            onFindRoutines={onFindRoutines}
            onFindByMuscle={onFindByMuscle}
            {...loaded}
          >
            <NextRoutine place={place} />
          </Opened>
        )}
      </PageLoad>
    </div>
  );
}

function Opened({
  routine,
  unitSystem,
  arrived,
  onFindRoutines,
  onFindByMuscle,
  children,
}: {
  routine: Routine;
  unitSystem: UnitSystem;
  arrived: boolean;
  onFindRoutines: () => void;
  onFindByMuscle: () => void;
  children: React.ReactNode;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  const support = useRef<HTMLElement>(null);
  const available = useAvailableEquipment();
  // Nothing in the app moves to a new page's start, so a routine opened from the list does.
  useEffect(() => {
    if (!arrived || heading.current === null) return;
    const scroller = scrollerOf(heading.current);
    if (scroller) scroller.scrollTop = 0;
    if (focusIsLost()) heading.current.focus({ preventScroll: true });
  }, [arrived]);
  return (
    <article aria-labelledby="routine-name" className="flex flex-col gap-3 sm:gap-4">
      <RoutineHeader
        routine={routine}
        headingRef={heading}
        available={available}
        support={support}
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
          <RoutineTags id={routine.id} />
        )}
      </div>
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
