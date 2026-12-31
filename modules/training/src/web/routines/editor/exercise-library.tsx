import {
  AddAction,
  Button,
  GroupedList,
  PageLoad,
  PillToggle,
  ResultsCount,
  SearchField,
  Tooltip,
  useText,
} from "@wellkin/core/web";
import { ArrowLeftRight, Check, ChevronRight } from "lucide-react";
import { type RefObject, useId, useLayoutEffect, useRef } from "react";
import type { ExerciseSummary } from "../../exercises-query.ts";
import { CountOn } from "../../facet-parts.tsx";
import { FavouriteAnnouncer, FavouriteStar } from "../../favourite-toggle.tsx";
import { type TrainingText, useTrainingText } from "../../training-text.ts";
import { useRoutineScope } from "../routine-scope.tsx";
import { AddingTo } from "./adding-to.tsx";
import { LibraryFilters, type LibraryFiltersProps } from "./library-filters.tsx";
import { useEditor } from "./editor-context.ts";
import { FullNote } from "./full-note.tsx";
import { type Destination, fullAt } from "./step-operations.ts";
import { usePlaceText } from "./use-place-text.ts";
import { groupKeyOf, type LibraryView } from "./use-library-view.ts";

/** How many of a group show at first; the rest wait behind Show more. */
const FIRST = 16;

const VIEWS = [
  { value: "all", label: { key: "modules.training.catalogue.all" } },
  { value: "favourites", label: { key: "modules.training.catalogue.favourites" } },
] as const satisfies readonly { value: string; label: TrainingText }[];

export interface ExerciseLibraryProps {
  view: LibraryView;
  /** Whether it is beside the routine: its filters then open in it, not in a sheet over it. */
  isBeside: boolean;
  /** Where an exercise is added. */
  destination: Destination;
  onAddToEnd: () => void;
  /** The exercises the routine has already. */
  used: ReadonlySet<string>;
  onAdd: (exercise: ExerciseSummary) => void;
  /** How its search stays in view as the list scrolls, in the panel or sheet it is in. */
  headerClassName: string;
}

/**
 * The exercise library, to add from: where to, a search, and every exercise by activity. Beside a
 * system routine it has no favourites.
 */
export function ExerciseLibrary({ headerClassName, ...props }: ExerciseLibraryProps) {
  const { view } = props;
  const { system } = useRoutineScope();
  const search = useRef<HTMLDivElement>(null);
  return (
    <div className="flex flex-col gap-3">
      <div
        className={`bg-surface border-border sticky z-1 flex flex-col gap-3 border-b ${headerClassName}`}
      >
        <Place destination={props.destination} onAddToEnd={props.onAddToEnd} />
        <div ref={search}>
          <SearchField
            label={{ key: "modules.training.catalogue.search" } satisfies TrainingText}
            value={view.search}
            onChange={view.setSearch}
          />
        </div>
      </div>
      <PageLoad query={view.query}>
        {({ options, available, exercises }) => (
          <Results
            {...props}
            isEmpty={exercises.length === 0}
            filters={{ view, options, available }}
            // What cleared the search is gone with it.
            onCleared={() => search.current?.querySelector("input")?.focus()}
          />
        )}
      </PageLoad>
      {!system && <FavouriteAnnouncer kind="exercise" />}
    </div>
  );
}

/** Says why nothing more can be added, where it otherwise says where to. */
const LIBRARY_FULL = "library-full";

function Place({
  destination,
  onAddToEnd,
}: Pick<ExerciseLibraryProps, "destination" | "onAddToEnd">) {
  const say = useTrainingText();
  const { isEnd } = usePlaceText(destination);
  const place = useRef<HTMLParagraphElement>(null);
  const full = fullAt(useEditor().draft, destination);
  if (full !== null) {
    return (
      <FullNote
        id={LIBRARY_FULL}
        of={full}
        className="bg-accent-surface border-accent-border text-text rounded-lg border px-4 py-2"
      />
    );
  }
  return (
    <div className="bg-accent-surface border-accent-border text-text flex min-h-11 items-center justify-between gap-x-3 rounded-lg border ps-4 pe-3">
      <p ref={place} role="status" tabIndex={-1} className="min-w-0 py-2 [overflow-wrap:anywhere]">
        <AddingTo destination={destination} />
      </p>
      {!isEnd && (
        <Button
          variant="link"
          className="text-primary-hover shrink-0"
          onClick={() => {
            onAddToEnd();
            // The button goes once used.
            place.current?.focus();
          }}
        >
          {say({ key: "modules.training.routines.editor.library.addToEnd" })}
        </Button>
      )}
    </div>
  );
}

/** How many exercises the library shows, how many it hides unsure, and the filters that are on. */
export function useResultsText(view: LibraryView): string {
  const say = useTrainingText();
  const text = useText();
  const { shownCount: count, hiddenUnknown: hidden, filtersOn } = view;
  const results = say(
    hidden > 0
      ? { key: "modules.training.catalogue.countFitting", values: { count, hidden } }
      : { key: "modules.training.catalogue.count", values: { count } },
  );
  if (filtersOn === 0) return results;
  return say({
    key: "modules.training.routines.editor.library.filtered",
    values: {
      count: results,
      filters: text({ key: "core.filters.on", values: { count: filtersOn } }),
    },
  });
}

/** Keeps where the panel or sheet around it is scrolled to in `kept`, and starts from there. */
function useKeptScroll(kept: RefObject<number>) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    let scroller = ref.current?.parentElement ?? null;
    while (scroller && getComputedStyle(scroller).overflowY !== "auto") {
      scroller = scroller.parentElement;
    }
    if (!scroller) return undefined;
    const box = scroller;
    box.scrollTop = kept.current;
    const keep = () => {
      kept.current = box.scrollTop;
    };
    box.addEventListener("scroll", keep);
    return () => box.removeEventListener("scroll", keep);
  }, [kept]);
  return ref;
}

function Results({
  view,
  isBeside,
  isEmpty,
  filters,
  destination,
  used,
  onAdd,
  onCleared,
}: Pick<ExerciseLibraryProps, "view" | "isBeside" | "destination" | "used" | "onAdd"> & {
  /** Whether the library has no exercises at all. */
  isEmpty: boolean;
  filters: LibraryFiltersProps;
  /** Moves focus on once the search and filters are cleared. */
  onCleared: () => void;
}) {
  const say = useTrainingText();
  const { system } = useRoutineScope();
  const results = useResultsText(view);
  const filtersButton = useRef<HTMLButtonElement>(null);
  const top = useKeptScroll(view.scrolledTo);
  const isFull = fullAt(useEditor().draft, destination) !== null;
  const count = (items: number) =>
    say({ key: "modules.training.catalogue.count", values: { count: items } });
  return (
    <div ref={top} className="flex flex-col gap-3">
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-x-2">
          {!system && (
            <PillToggle
              label={{ key: "modules.training.catalogue.show" } satisfies TrainingText}
              options={VIEWS}
              value={view.show}
              onChange={view.setShow}
            />
          )}
          <FiltersButton view={view} isBeside={isBeside} ref={filtersButton} />
        </div>
        {isBeside && view.areFiltersOpen && (
          <FiltersBox>
            <LibraryFilters {...filters} />
          </FiltersBox>
        )}
        <ResultsCount
          onClearFilters={
            view.filtersOn > 0
              ? () => {
                  view.clearFilters();
                  // Clear filters is gone with them.
                  filtersButton.current?.focus();
                }
              : undefined
          }
        >
          {results}
        </ResultsCount>
      </div>
      {view.viewedCount === 0 ? (
        <p className="text-text-muted">
          {say({
            key: isEmpty
              ? "modules.training.catalogue.empty"
              : "modules.training.catalogue.noFavourites",
          })}
        </p>
      ) : view.shownCount === 0 ? (
        <NoneMatch view={view} onCleared={onCleared} />
      ) : (
        <GroupedList
          inPanel
          disclosure={view.disclosure}
          groups={view.groups.map(({ activity, items }) => {
            const key = groupKeyOf(activity);
            const listed = view.isWhole(key) ? items : items.slice(0, FIRST);
            const more = items.length - listed.length;
            return {
              key,
              heading: activity?.name ?? say({ key: "modules.training.activity.unspecified" }),
              count: items.length,
              countLabel: count(items.length),
              children: (
                <>
                  {listed.map((exercise) => (
                    <Row
                      key={exercise.id}
                      exercise={exercise}
                      isReplacing={destination.kind === "replace"}
                      isFull={isFull}
                      isUsed={used.has(exercise.id)}
                      isPreviewed={view.previewed?.id === exercise.id}
                      onPreview={() => view.preview(exercise.id)}
                      onAdd={() => onAdd(exercise)}
                    />
                  ))}
                  {more > 0 && (
                    <li className="px-2">
                      <Button variant="link" onClick={() => view.showWhole(key)}>
                        {say({ key: "modules.training.routines.showMore" })}
                        <span className="font-normal">
                          {say({
                            key: "modules.training.routines.editor.library.showMore.count",
                            values: { count: String(more) },
                          })}
                        </span>
                      </Button>
                    </li>
                  )}
                </>
              ),
            };
          })}
        />
      )}
    </div>
  );
}

const FILTERS_BOX = "library-filters";

/** Opens the filters and says how many are on, as they may narrow the list out of sight. */
function FiltersButton({
  view,
  isBeside,
  ref,
}: Pick<ExerciseLibraryProps, "view" | "isBeside"> & { ref: RefObject<HTMLButtonElement | null> }) {
  const text = useText();
  const id = useId();
  const { filtersOn: on, areFiltersOpen: isOpen } = view;
  return (
    <Button
      ref={ref}
      variant="link"
      aria-expanded={isOpen}
      aria-controls={isBeside && isOpen ? FILTERS_BOX : undefined}
      aria-haspopup={isBeside ? undefined : "dialog"}
      aria-describedby={on > 0 ? `${id}-on` : undefined}
      onClick={() => view.setFiltersOpen(!isOpen)}
      className="ms-auto gap-1"
    >
      {text({ key: "core.filters.title" })}
      <CountOn
        id={`${id}-on`}
        count={on}
        spoken={text({ key: "core.filters.on", values: { count: on } })}
      />
      <ChevronRight
        aria-hidden
        className={`size-4.5 transition-transform ${isBeside && isOpen ? "rotate-90" : ""}`}
      />
    </Button>
  );
}

function FiltersBox({ children }: { children: React.ReactNode }) {
  const text = useText();
  return (
    <div
      id={FILTERS_BOX}
      role="group"
      aria-label={text({ key: "core.filters.title" })}
      className="border-border rounded-lg border px-3 pt-2 pb-2"
    >
      {children}
    </div>
  );
}

/** In place of the list when nothing is left: what narrowed it, and the way back. */
function NoneMatch({ view, onCleared }: { view: LibraryView; onCleared: () => void }) {
  const say = useTrainingText();
  const text = useText();
  const search = view.search.trim();
  const by = search === "" ? "filters" : view.filtersOn > 0 ? "both" : "search";
  const { message, hint, clear } = {
    both: {
      message: say({
        key: "modules.training.routines.editor.library.noMatch.both",
        values: { search },
      }),
      hint: say({ key: "modules.training.routines.editor.library.noMatch.tryBoth" }),
      clear: text({ key: "core.filters.clearAll" }),
    },
    search: {
      message: say({
        key: "modules.training.routines.editor.library.noMatch.search",
        values: { search },
      }),
      hint: say({ key: "modules.training.routines.editor.library.noMatch.trySearch" }),
      // The search's own Clear is in view, so there is no second one.
      clear: null,
    },
    filters: {
      message: say({ key: "modules.training.routines.editor.library.noMatch.filters" }),
      hint: say({ key: "modules.training.routines.editor.library.noMatch.tryFilters" }),
      clear: text({ key: "core.filters.clear" }),
    },
  }[by];
  return (
    <div className="border-border flex flex-col items-start gap-2 border-t px-2 py-6">
      <div role="status" className="flex flex-col gap-2">
        <p className="text-text-strong font-semibold [overflow-wrap:anywhere]">{message}</p>
        <p className="text-text-muted">{hint}</p>
      </div>
      {clear !== null && (
        <Button
          variant="secondary"
          onClick={() => {
            view.clearAll();
            onCleared();
          }}
        >
          {clear}
        </Button>
      )}
    </div>
  );
}

const ROW_ACTION =
  "hover:not-disabled:bg-primary hover:not-disabled:text-on-primary size-11 justify-center rounded-lg";

function Row({
  exercise,
  isReplacing,
  isFull,
  isUsed,
  isPreviewed,
  onPreview,
  onAdd,
}: {
  exercise: ExerciseSummary;
  /** Whether it goes in place of another, not beside it. */
  isReplacing: boolean;
  /** Whether the routine has no room for it. */
  isFull: boolean;
  isUsed: boolean;
  isPreviewed: boolean;
  onPreview: () => void;
  onAdd: () => void;
}) {
  const say = useTrainingText();
  const { system } = useRoutineScope();
  return (
    <li
      className={`flex items-center rounded-md px-2 ${isPreviewed ? "bg-selected/50" : "hover:bg-accent-surface"}`}
    >
      <button
        type="button"
        data-exercise={exercise.id}
        aria-haspopup="dialog"
        aria-expanded={isPreviewed}
        onClick={onPreview}
        className="group flex min-h-12 min-w-0 flex-1 flex-col justify-center text-left"
      >
        <span className="text-text-strong font-medium [overflow-wrap:anywhere] underline-offset-4 group-hover:underline">
          {exercise.name}
        </span>
        {isUsed && (
          <span className="inline-flex items-center gap-1 text-sm">
            <Check aria-hidden className="text-success size-3.5" />
            {say({ key: "modules.training.routines.editor.library.inRoutine" })}
          </span>
        )}
      </button>
      {!system && <FavouriteStar kind="exercise" item={exercise} />}
      {isReplacing ? (
        <Tooltip text={say({ key: "modules.training.routines.libraryChange.replace" })}>
          <Button
            variant="link"
            aria-label={say({
              key: "modules.training.routines.libraryChange.replaceWith",
              values: { name: exercise.name },
            })}
            className={ROW_ACTION}
            onClick={onAdd}
          >
            <ArrowLeftRight aria-hidden className="size-4 shrink-0" />
          </Button>
        </Tooltip>
      ) : (
        <AddAction
          iconOnly
          label={
            {
              key: "modules.training.routines.editor.library.add",
              values: { name: exercise.name },
            } satisfies TrainingText
          }
          tooltip={
            { key: "modules.training.routines.editor.library.addThis" } satisfies TrainingText
          }
          className={ROW_ACTION}
          disabled={isFull}
          aria-describedby={isFull ? LIBRARY_FULL : undefined}
          onClick={onAdd}
        />
      )}
    </li>
  );
}
