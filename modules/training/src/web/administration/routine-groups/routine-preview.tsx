import { useQuery } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import type { UnitSystem } from "@wellkin/core";
import { Button, PageLoad, type PageQuery, Sheet, TextLink, useText } from "@wellkin/core/web";
import { ChevronLeft, Info, Plus } from "lucide-react";
import { type ReactNode, useEffect, useRef } from "react";
import type { RoutineStep } from "../../../routine/routine-document.ts";
import { stepNumber, toFinish } from "../../../routine/routine-readiness.ts";
import { MuscleFigure } from "../../muscle-figure.tsx";
import { listOf } from "../../names-text.ts";
import { RoutineOutline } from "../../routines/routine-outline.tsx";
import { SystemRoutines } from "../../routines/routine-scope.tsx";
import { MuscleSets } from "../../routines/routine-support.tsx";
import { prefsQuery, type Routine, routineQuery } from "../../routines/routines-query.ts";
import { muscleName, needText } from "../../routines/summary-text.ts";
import { timeText } from "../../routines/time-text.ts";
import { useNarrowPage } from "../../routines/use-narrow-page.ts";
import { type TrainingText, useTrainingText } from "../../training-text.ts";
import { ADMINISTRATION_ROUTINES_PATH } from "../paths.ts";
import type { GroupRoutine } from "./groups-query.ts";
import { MuscleGaps } from "./muscle-gaps.tsx";
import { InGroup } from "./routine-library.tsx";
import { SideCard } from "./side-card.tsx";
import type { GroupSide } from "./use-group-side.ts";

/**
 * A routine to look at before or after adding it, without leaving the group: what it is, the
 * muscles and equipment it uses, and its steps as its own page words them.
 */
export function RoutinePreview({
  side,
  routine,
  isInGroup,
  onAdd,
}: {
  side: GroupSide;
  /** What the group knows of it: its name at once, and the rest as it is read. */
  routine: GroupRoutine;
  isInGroup: boolean;
  onAdd: () => void;
}) {
  const say = useTrainingText();
  const isNarrow = useNarrowPage();
  const heading = useRef<HTMLHeadingElement>(null);
  const added = useRef<HTMLDivElement>(null);
  const { isBeside, closePreview } = side;
  useEffect(() => {
    if (isBeside) heading.current?.focus({ preventScroll: true });
  }, [isBeside]);
  // Its Add goes once used, and what stands there instead says why.
  const wasInGroup = useRef(isInGroup);
  useEffect(() => {
    if (isInGroup && !wasInGroup.current) added.current?.focus();
    wasInGroup.current = isInGroup;
  }, [isInGroup]);
  const footer = isInGroup ? (
    <div className="flex min-h-11 items-center max-sm:w-full">
      <div ref={added} tabIndex={-1} className="-mx-1 flex rounded-sm px-1">
        <InGroup />
      </div>
    </div>
  ) : routine.retiredAt === null ? (
    <Button variant="secondary" className="max-sm:w-full max-sm:justify-center" onClick={onAdd}>
      {!isNarrow && <Plus aria-hidden className="size-5" />}
      {say({ key: "modules.training.administration.groups.preview.add" })}
    </Button>
  ) : undefined;
  const about = (
    <div className="pt-3">
      <About id={routine.id} />
    </div>
  );
  if (!isBeside) {
    return (
      <Sheet
        title={routine.name}
        placement={isNarrow ? "bottom" : "side"}
        onClose={closePreview}
        footer={footer}
      >
        {about}
      </Sheet>
    );
  }
  return (
    <SideCard
      label={{ key: "modules.training.administration.groups.preview" }}
      above={
        side.previewed?.from === "library" && (
          <button
            type="button"
            onClick={closePreview}
            className="text-text-muted hover:text-text -mx-1 flex min-h-11 items-center gap-1 self-start rounded-sm px-1"
          >
            <ChevronLeft aria-hidden className="size-4" />
            {say({ key: "modules.training.administration.groups.library" })}
          </button>
        )
      }
      title={routine.name}
      heading={heading}
      close={{ key: "modules.training.administration.groups.preview.close" }}
      onClose={closePreview}
      footer={footer}
    >
      {about}
    </SideCard>
  );
}

function About({ id }: { id: string }) {
  const client = useClient();
  const routine = useQuery(routineQuery(client, id));
  const prefs = useQuery(prefsQuery(client));
  const page: PageQuery<{ routine: Routine; unitSystem: UnitSystem }> = {
    ...(routine.isSuccess && prefs.isSuccess
      ? {
          status: "success",
          data: { routine: routine.data, unitSystem: prefs.data.unitSystem },
        }
      : { status: routine.isError || prefs.isError ? "error" : "pending" }),
    refetch: () => Promise.all([routine.refetch(), prefs.refetch()]),
  };
  return <PageLoad query={page}>{(loaded) => <Details {...loaded} />}</PageLoad>;
}

function Details({ routine, unitSystem }: { routine: Routine; unitSystem: UnitSystem }) {
  const say = useTrainingText();
  const text = useText();
  const { level, description, exerciseCount, time, equipment, ready, retiredAt } = routine;
  const facts = [
    ...(level === null ? [] : [say({ key: `modules.training.routines.level.${level}` })]),
    say({ key: "modules.training.routines.exercises", values: { count: exerciseCount } }),
    timeText(time, { text }).replaceAll(" ", "\u00a0"),
  ].join(" · ");
  const needs = [
    ...equipment.needs.map((need) => needText(need, say)),
    ...(equipment.unspecified.length > 0
      ? [say({ key: "modules.training.routines.equipment.someUnspecified" })]
      : []),
  ];
  return (
    <div className="flex flex-col gap-3">
      <p className="text-text-muted">{facts}</p>
      {retiredAt !== null ? (
        <Standing title={say({ key: "modules.training.administration.groups.retired" })}>
          {say({ key: "modules.training.administration.groups.preview.retired" })}
        </Standing>
      ) : (
        !ready && (
          <Standing title={say({ key: "modules.training.administration.groups.preview.notReady" })}>
            {[...new Set(toDo(routine).map(say))].join(" ")}
          </Standing>
        )
      )}
      {description !== null && <p className="break-words whitespace-pre-line">{description}</p>}
      <Muscles routine={routine} />
      <div>
        <p className="text-text-muted text-sm">
          {say({ key: "modules.training.detail.equipment" })}
        </p>
        <p className="font-semibold break-words">
          {needs.length === 0 ? say({ key: "modules.training.equipment.none" }) : needs.join(", ")}
        </p>
      </div>
      <SystemRoutines>
        <RoutineOutline routine={routine} unitSystem={unitSystem} />
      </SystemRoutines>
      <TextLink
        to={`${ADMINISTRATION_ROUTINES_PATH}/${routine.id}`}
        chevron
        className="self-start rounded-sm"
      >
        {say({ key: "modules.training.administration.groups.preview.open" })}
      </TextLink>
    </div>
  );
}

const Standing = ({ title, children }: { title: string; children: ReactNode }) => (
  <div className="flex items-start gap-2.5">
    <Info aria-hidden className="mt-0.5 size-5 shrink-0" />
    <div className="min-w-0">
      <p className="text-text-strong font-semibold">{title}</p>
      <p className="text-text-muted text-sm">{children}</p>
    </div>
  </div>
);

/** What the routine needs before it is ready to use, in the order of its steps. */
function toDo({ name, steps, exercises }: Routine): TrainingText[] {
  const isRemoved = (id: string) =>
    (exercises.find((each) => each.id === id)?.name ?? null) === null;
  const numberOf = (stepId: string) =>
    String(
      stepNumber(
        steps,
        steps.findIndex((step: RoutineStep) => step.id === stepId),
      ),
    );
  return toFinish({ name, steps }, isRemoved).flatMap((missing): TrainingText[] => {
    // A stored routine always has a name.
    if (missing.kind === "name") return [];
    if (missing.kind === "emptySeries") {
      return [
        {
          key: "modules.training.administration.groups.preview.toDo.emptySeries",
          values: { number: numberOf(missing.stepId) },
        },
      ];
    }
    return [{ key: `modules.training.administration.groups.preview.toDo.${missing.kind}` }];
  });
}

/** Its muscles with their working sets, or their names alone where it only stretches them. */
function Muscles({ routine: { muscles, exercises } }: { routine: Routine }) {
  const say = useTrainingText();
  const primary = muscles.primary.map(({ id }) => id);
  const counted = muscles.primary.filter(({ sets }) => sets > 0);
  const { secondary, stretches } = muscles;
  const isKnown = primary.length + secondary.length > 0;
  const namesOf = (ids: readonly string[]) =>
    ids.flatMap((id) => exercises.find((exercise) => exercise.id === id)?.name ?? []);
  const worked = { primary, secondary };
  return (
    <>
      <div className="flex items-center gap-5">
        <div className="flex shrink-0 gap-2.5" aria-hidden>
          <MuscleFigure side="front" worked={worked} size="preview" />
          <MuscleFigure side="back" worked={worked} size="preview" />
        </div>
        <div className="min-w-0 flex-1">
          {!isKnown ? (
            <p className="text-text-muted">
              {say({ key: "modules.training.variations.musclesUnspecified" })}
            </p>
          ) : stretches || counted.length === 0 ? (
            <>
              <p className="text-sm font-semibold">
                {say({
                  key: stretches
                    ? "modules.training.routines.support.stretches"
                    : primary.length > 0
                      ? "modules.training.muscles.primary"
                      : "modules.training.muscles.secondary",
                })}
              </p>
              <p className="text-sm">
                {listOf((primary.length > 0 ? primary : secondary).map(muscleName))}
              </p>
            </>
          ) : (
            <MuscleSets primary={counted} />
          )}
        </div>
      </div>
      <MuscleGaps
        uncounted={namesOf(muscles.uncounted)}
        unspecified={namesOf(muscles.unspecified)}
        isIncomplete={muscles.unspecified.length > 0}
      />
    </>
  );
}
