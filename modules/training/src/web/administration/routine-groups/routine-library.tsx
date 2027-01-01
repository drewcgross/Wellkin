import { useQuery } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import { AddAction, Button, PageLoad, ResultsCount, SearchField, Sheet } from "@wellkin/core/web";
import { Check } from "lucide-react";
import { useEffect, useId, useRef } from "react";
import { MuscleThumbnail } from "../../muscle-figure.tsx";
import { useKeptScroll } from "../../routines/editor/use-kept-scroll.ts";
import { systemRoutinesQuery } from "../../routines/routines-query.ts";
import { type TrainingText, useTrainingText } from "../../training-text.ts";
import { useRoutineFacts } from "./group-routines.tsx";
import type { GroupRoutine } from "./groups-query.ts";
import { SideCard } from "./side-card.tsx";
import type { GroupSide } from "./use-group-side.ts";

interface RoutineLibraryProps {
  side: GroupSide;
  /** The routines in the group already, by id. */
  inGroup: ReadonlySet<string>;
  onAdd: (routine: GroupRoutine) => void;
}

const TITLE = {
  key: "modules.training.administration.groups.library",
} as const satisfies TrainingText;

/**
 * Wellkin's routines, to look at and to add to the group: all but the retired, by name. It stays
 * open as routines are added, beside the group where there is room, else in a sheet over it.
 */
export function RoutineLibrary({ side, inGroup, onAdd }: RoutineLibraryProps) {
  const say = useTrainingText();
  const query = useQuery(systemRoutinesQuery(useClient()));
  const box = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const focus = side.library?.focus ?? null;
  const nameOf = (id: string) =>
    box.current?.querySelector<HTMLElement>(`[data-library="${CSS.escape(id)}"]`);
  useEffect(() => {
    if (focus === null) return;
    const row =
      focus === "heading"
        ? null
        : box.current?.querySelector<HTMLElement>(`[data-library="${CSS.escape(focus.routine)}"]`);
    // Where it is scrolled to is kept, so the row is in view already.
    (row ?? heading.current)?.focus({ preventScroll: true });
  }, [focus]);
  const wanted = side.search.trim().toLowerCase();
  const search = {
    field: (
      <SearchField
        label={
          { key: "modules.training.administration.groups.library.search" } satisfies TrainingText
        }
        value={side.search}
        onChange={side.setSearch}
      />
    ),
    found: (query.data?.items ?? []).filter(
      ({ retiredAt, name }) => retiredAt === null && name.toLowerCase().includes(wanted),
    ),
  };
  const count = query.isSuccess && (
    // Its height is for a Clear filters it never has here.
    <div className="-mx-1 -my-1.5">
      <ResultsCount>
        {say({
          key: "modules.training.routines.count",
          values: { count: search.found.length },
        })}
      </ResultsCount>
    </div>
  );
  const list = (
    <div ref={box}>
      <PageLoad query={query}>
        {() => (
          <Found
            side={side}
            found={search.found}
            inGroup={inGroup}
            onAdd={(routine) => {
              onAdd(routine);
              // Its Add goes once used; its name stays.
              nameOf(routine.id)?.focus();
            }}
            onCleared={() => box.current?.closest("aside, dialog")?.querySelector("input")?.focus()}
          />
        )}
      </PageLoad>
    </div>
  );
  if (side.isBeside) {
    return (
      <SideCard
        label={TITLE}
        title={say(TITLE)}
        heading={heading}
        isFullHeight
        close={{ key: "modules.training.administration.groups.library.close" }}
        onClose={side.closeLibrary}
        header={
          <>
            {search.field}
            {count}
          </>
        }
      >
        {list}
      </SideCard>
    );
  }
  return (
    <Sheet
      title={say(TITLE)}
      onClose={side.closeLibrary}
      footer={
        <Button onClick={side.closeLibrary}>
          {say({ key: "modules.training.routines.editor.finished" })}
        </Button>
      }
    >
      <div className="flex flex-col gap-2">
        {search.field}
        {count}
        {list}
      </div>
    </Sheet>
  );
}

function Found({
  side,
  found,
  inGroup,
  onAdd,
  onCleared,
}: RoutineLibraryProps & {
  found: readonly GroupRoutine[];
  /** Moves focus on once the search is cleared. */
  onCleared: () => void;
}) {
  const say = useTrainingText();
  const top = useKeptScroll(side.scrolledTo);
  if (found.length === 0) {
    const search = side.search.trim();
    if (search === "") {
      return (
        <p className="text-text-muted py-5">
          {say({ key: "modules.training.administration.groups.library.empty" })}
        </p>
      );
    }
    return (
      <div ref={top} className="flex flex-col items-start gap-2 py-5">
        <p className="text-text-strong font-semibold [overflow-wrap:anywhere]">
          {say({
            key: "modules.training.administration.groups.library.noMatch",
            values: { search },
          })}
        </p>
        <p className="text-text-muted">
          {say({ key: "modules.training.administration.groups.library.noMatch.try" })}
        </p>
        <Button
          variant="secondary"
          onClick={() => {
            side.setSearch("");
            onCleared();
          }}
        >
          {say({ key: "modules.training.administration.groups.library.clear" })}
        </Button>
      </div>
    );
  }
  return (
    <div ref={top}>
      <ul>
        {found.map((routine) => (
          <Row
            key={routine.id}
            routine={routine}
            isInGroup={inGroup.has(routine.id)}
            onPreview={() => side.preview(routine.id, "library")}
            onAdd={() => onAdd(routine)}
          />
        ))}
      </ul>
    </div>
  );
}

/** Says that a routine is in the group already. */
export function InGroup({ id }: { id?: string }) {
  const say = useTrainingText();
  return (
    <span id={id} className="inline-flex items-center gap-1 text-sm">
      <Check aria-hidden className="text-success size-3.5" />
      {say({ key: "modules.training.administration.groups.library.inGroup" })}
    </span>
  );
}

/** What scrolls the rows cuts off what passes its edge, so the tooltip keeps to it. */
const TOOLTIP =
  "[&_[role=tooltip]]:-ml-4 first:[&_[role=tooltip]]:top-full first:[&_[role=tooltip]]:bottom-auto";

function Row({
  routine,
  isInGroup,
  onPreview,
  onAdd,
}: {
  routine: GroupRoutine;
  isInGroup: boolean;
  onPreview: () => void;
  onAdd: () => void;
}) {
  const say = useTrainingText();
  const factsOf = useRoutineFacts();
  const id = useId();
  const { name, muscles } = routine;
  return (
    <li className={`border-border flex items-center gap-3 py-2.5 not-first:border-t ${TOOLTIP}`}>
      <MuscleThumbnail
        size="library"
        primary={muscles.primary.map((muscle) => muscle.id)}
        sought={muscles.primary.length > 0 ? [] : muscles.secondary}
      />
      <div className="flex min-w-0 flex-1 flex-col items-start gap-0.5 break-words">
        <button
          type="button"
          data-library={routine.id}
          aria-describedby={isInGroup ? `${id}-in` : undefined}
          onClick={onPreview}
          className="text-text-strong -mx-1 min-h-6 max-w-full rounded-sm px-1 text-left font-semibold underline-offset-3 hover:underline focus-visible:outline-offset-0"
        >
          {/* oxlint-disable-next-line wellkin/fixed-control-label -- the button's text is the name of the routine it opens */}
          {name}
        </button>
        <p className="text-text-muted text-sm">{factsOf(routine, true)}</p>
        {!routine.ready && (
          <p className="text-sm font-semibold">
            {say({ key: "modules.training.administration.routines.notReady" })}
          </p>
        )}
        {isInGroup && <InGroup id={`${id}-in`} />}
      </div>
      {!isInGroup && (
        <AddAction
          iconOnly
          label={
            {
              key: "modules.training.administration.groups.add.one",
              values: { name },
            } satisfies TrainingText
          }
          tooltip={
            { key: "modules.training.administration.groups.preview.add" } satisfies TrainingText
          }
          className="hover:not-disabled:bg-primary hover:not-disabled:text-on-primary size-11 justify-center rounded-lg"
          onClick={onAdd}
        />
      )}
    </li>
  );
}
