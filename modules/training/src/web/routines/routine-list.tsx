import {
  Button,
  ButtonLink,
  DelayedSpinner,
  type GroupDisclosure,
  GroupedList,
  NoMatch,
  PillToggle,
  ResultsCount,
  SearchField,
  useText,
} from "@wellkin/core/web";
import { CircleAlert, Plus } from "lucide-react";
import { type RefObject, useEffect, useRef, useState } from "react";
import type { SavedEquipment } from "../equipment-query.ts";
import { NEW_ROUTINE_PATH } from "../paths.ts";
import { type TrainingText, useTrainingText } from "../training-text.ts";
import { focusIsLost, type ListPlace } from "./list-place.ts";
import { ChosenFilters } from "./routine-chosen-filters.tsx";
import {
  type FacetDisclosure,
  ChoicesSheet,
  FiltersPanel,
  RoutineFilterControls,
} from "./routine-filter-panel.tsx";
import {
  filterRoutines,
  filtersOn,
  isNarrowed,
  musclesOn,
  NO_FILTERS,
  type Offered,
} from "./routine-filters.ts";
import { byGroup, findRoutines } from "./routine-listing.ts";
import {
  MuscleChoosing,
  type MuscleChoosingState,
  type MuscleSource,
} from "./routine-muscle-choosing.tsx";
import { byInvolvement, NO_MUSCLES } from "./routine-muscle-filter.ts";
import { RoutineRow } from "./routine-row.tsx";
import type { TaggedRoutine } from "./routines-query.ts";
import type { RoutineShow, RoutinesView } from "./routines-view.ts";
import { chosenPhrase } from "./summary-text.ts";
import { useNarrowPage, useOneColumn } from "./use-narrow-page.ts";

const SHOW = [
  { value: "all", label: { key: "modules.training.routines.show.all" } satisfies TrainingText },
  { value: "yours", label: { key: "modules.training.routines.show.yours" } satisfies TrainingText },
  {
    value: "favourites",
    label: { key: "modules.training.catalogue.favourites" } satisfies TrainingText,
  },
] as const satisfies readonly { value: RoutineShow; label: TrainingText }[];

/**
 * The routines to look through: search by name, all of them, the user's own or their
 * favourites, the muscles to work and to
 * avoid, and the filters, then the routines under their headings, the user's unfinished ones last.
 * Muscles to work replace those headings with how the routines work them. The muscles and the
 * filters stand beside the list where there is room, and open over it where there isn't; above it
 * either way is what is chosen, how many routines that leaves, and how many it hides because they
 * don't say enough.
 * While the filters need the user's equipment and it isn't known, only the results wait for it.
 * Every routine is listed alike: nothing suggests one is recommended.
 */
export function RoutineList({
  routines,
  offered,
  favourites,
  view,
  groups: disclosure,
  facets,
  choosing,
  source,
  place,
  count,
  equipment,
}: {
  /** Every routine that could be listed, the retired ones included. */
  routines: readonly TaggedRoutine[];
  /** What the filters offer of them. */
  offered: Offered;
  /** The ids of the user's favourites. */
  favourites: readonly string[];
  view: RoutinesView;
  groups: GroupDisclosure;
  facets: FacetDisclosure;
  choosing: MuscleChoosingState;
  /** The routine whose muscles are tinted, when the user came from one to find others. */
  source: MuscleSource | undefined;
  place: ListPlace;
  /** How many are listed, which takes focus when what had it goes. */
  count: RefObject<HTMLDivElement | null>;
  /** The user's equipment, its data undefined while it loads or when it couldn't be loaded. */
  equipment: {
    data: SavedEquipment | undefined;
    isError: boolean;
    refetch: () => unknown;
  };
}) {
  const say = useTrainingText();
  const text = useText();
  const oneColumn = useOneColumn();
  const phone = useNarrowPage();
  const [filtersOpen, setFiltersOpen] = useState(false);
  // One unmarked among the favourites leaves the list, and the star that had focus with it.
  const before = useRef(favourites);
  useEffect(() => {
    if (before.current !== favourites && focusIsLost()) count.current?.focus();
    before.current = favourites;
  }, [favourites, count]);
  if (routines.length === 0) return <NoRoutines />;
  const { search, show, filters, changeSearch, changeShow, clear, linkTo } = view;
  const available = equipment.data?.available;
  // Nothing is listed as fitting before it is known to.
  const unknown = filters.fits && available === undefined;
  const failed = unknown && equipment.isError;
  const on = filtersOn(filters);
  const { shown, hidden } = filterRoutines(
    findRoutines(routines, { search, show, favourites, showRetired: filters.showRetired }),
    filters,
    available,
  );
  const countOf = (many: number) =>
    say({ key: "modules.training.routines.count", values: { count: many } });
  const groups =
    filters.work.length > 0
      ? byInvolvement(shown, filters.work).map(({ involvement, items }) => ({
          key: `work-${involvement}`,
          heading: say({
            key:
              involvement === "primary"
                ? "modules.training.routines.byMuscle.primarily"
                : "modules.training.routines.byMuscle.secondarily",
            values: { muscles: chosenPhrase(filters.work, say) },
          }),
          items,
        }))
      : byGroup(shown).map(({ group, items }) => ({
          key: group,
          heading: say({ key: `modules.training.routines.group.${group}` }),
          items,
        }));
  // In the order listed, whichever groups are closed: previous and next follow it.
  const results = groups.flatMap(({ items }) => items.map(({ id }) => id));
  const counted = unknown
    ? ""
    : [
        countOf(results.length),
        ...(hidden.muscles > 0
          ? [
              say({
                key: "modules.training.routines.byMuscle.hidden",
                values: { count: hidden.muscles },
              }),
            ]
          : []),
        ...(hidden.equipment > 0
          ? [
              say({
                key: "modules.training.routines.filters.hidden.equipment",
                values: { count: String(hidden.equipment) },
              }),
            ]
          : []),
      ].join(" · ");
  const isNarrow = search.trim() !== "" || isNarrowed(filters);
  const isOnlyRetired =
    show !== "favourites" &&
    !isNarrow &&
    routines.some(({ origin, retiredAt }) => origin === "private" && retiredAt !== null);
  // What clears a filter goes with it, so the count keeps the user's place.
  const keepPlace = () => count.current?.focus();
  const status = failed ? say(EQUIPMENT_FAILED) : counted;
  const muscles = (
    <MuscleChoosing
      state={choosing}
      chosen={filters}
      onChange={(next) => view.changeFilters((was) => ({ ...was, ...next(was) }))}
      source={source}
      inSheet={oneColumn}
    />
  );
  const controls = (
    <RoutineFilterControls
      filters={filters}
      onChange={view.changeFilters}
      offered={offered}
      available={available}
      facets={facets}
    />
  );
  return (
    <div className="flex items-start gap-6">
      {!oneColumn && (
        <FiltersPanel>
          {muscles}
          <div className="border-border border-t pt-3">{controls}</div>
        </FiltersPanel>
      )}
      <div className="@container max-w-224 min-w-0 flex-1">
        <section
          ref={place.list}
          tabIndex={-1}
          aria-label={say({ key: "modules.training.routines" })}
          className="card flex flex-col gap-3 p-3 outline-none sm:p-5"
        >
          <div role="search" className="flex flex-col gap-3 xl:flex-row xl:items-center xl:gap-4">
            <div className="flex items-center gap-4">
              <div className="flex-1 xl:w-75">
                <SearchField
                  label={{ key: "modules.training.routines.search" } satisfies TrainingText}
                  value={search}
                  onChange={changeSearch}
                />
              </div>
              {oneColumn && !phone && <NewRoutine />}
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
              <PillToggle
                label={{ key: "modules.training.routines.show" } satisfies TrainingText}
                options={SHOW}
                value={show}
                onChange={changeShow}
              />
              {oneColumn && (
                <div className="flex gap-2 sm:w-65">
                  <ChoicesSheet
                    title={say({ key: "modules.training.routines.byMuscle" })}
                    on={musclesOn(filters)}
                    spoken={say({
                      key: "modules.training.routines.byMuscle.on",
                      values: { count: musclesOn(filters) },
                    })}
                    open={choosing.sheetOpen}
                    onOpen={choosing.setSheetOpen}
                    results={status}
                    clear={say({ key: "modules.training.routines.byMuscle.clear" })}
                    onClear={() => view.changeFilters((was) => ({ ...was, ...NO_MUSCLES }))}
                  >
                    {muscles}
                  </ChoicesSheet>
                  <ChoicesSheet
                    title={text({ key: "core.filters.title" })}
                    on={on}
                    spoken={text({ key: "core.filters.on", values: { count: on } })}
                    open={filtersOpen}
                    onOpen={setFiltersOpen}
                    results={status}
                    clear={text({ key: "core.filters.clear" })}
                    onClear={() =>
                      view.changeFilters(({ work, avoid }) => ({ ...NO_FILTERS, work, avoid }))
                    }
                  >
                    {controls}
                  </ChoicesSheet>
                </div>
              )}
            </div>
            {!oneColumn && <NewRoutine className="ml-auto" />}
          </div>
          <ChosenFilters
            filters={filters}
            onChange={view.changeFilters}
            offered={offered}
            onNoneLeft={keepPlace}
          />
          {/* Stays for the focus it takes, whatever there is to count. */}
          <div className="flex items-center justify-between gap-2 max-sm:-my-2">
            <div ref={count} tabIndex={-1} className="min-w-0 outline-none">
              <ResultsCount
                onClearFilters={
                  isNarrowed(filters)
                    ? () => {
                        view.clearFilters();
                        keepPlace();
                      }
                    : undefined
                }
              >
                {counted}
              </ResultsCount>
            </div>
            {phone && <NewRoutine className="shrink-0" />}
          </div>
          {unknown ? (
            failed ? (
              <EquipmentFailed
                onTryAgain={() => {
                  keepPlace();
                  void equipment.refetch();
                }}
              />
            ) : (
              <DelayedSpinner className="min-h-80" />
            )
          ) : results.length > 0 ? (
            <GroupedList
              disclosure={disclosure}
              ruled
              groups={groups.map(({ key, heading, items }) => ({
                key,
                heading,
                count: items.length,
                countLabel: countOf(items.length),
                children: items.map((routine) => (
                  <RoutineRow
                    key={routine.id}
                    routine={routine}
                    link={linkTo(routine.id, results)}
                    markYours={show !== "yours"}
                    available={available}
                    chosen={filters}
                  />
                )),
              }))}
            />
          ) : isOnlyRetired ? (
            <div className="flex flex-col items-start gap-3 px-1">
              <p>{say({ key: "modules.training.routines.allRetired" })}</p>
              <Button
                variant="secondary"
                onClick={() => {
                  view.changeFilters((was) => ({ ...was, showRetired: true }));
                  keepPlace();
                }}
              >
                {say({ key: "modules.training.routines.showRetired" })}
              </Button>
            </div>
          ) : show !== "all" && !isNarrow ? (
            <p className="text-text-muted px-1">
              {say({
                key:
                  show === "yours"
                    ? "modules.training.routines.noneYours"
                    : "modules.training.routines.noFavourites",
              })}
            </p>
          ) : (
            <NoMatch message={say({ key: "modules.training.routines.noMatch" })} onClear={clear} />
          )}
        </section>
      </div>
    </div>
  );
}

const EQUIPMENT_FAILED = {
  key: "modules.training.routines.filters.equipment.loadFailed",
} as const satisfies TrainingText;

/** In the results' place: what fits can't be told without the user's equipment. */
function EquipmentFailed({ onTryAgain }: { onTryAgain: () => void }) {
  const say = useTrainingText();
  const text = useText();
  return (
    <div role="alert" className="flex flex-wrap items-center gap-3 px-1">
      <CircleAlert aria-hidden className="text-error size-5" />
      <span>{say(EQUIPMENT_FAILED)}</span>
      <Button variant="secondary" onClick={onTryAgain}>
        {text({ key: "core.actions.tryAgain" })}
      </Button>
    </div>
  );
}

/** Starts a routine of the user's own. */
function NewRoutine({ className }: { className?: string }) {
  const say = useTrainingText();
  return (
    <ButtonLink variant="link" to={NEW_ROUTINE_PATH} className={className}>
      <Plus aria-hidden className="size-4" />
      {say({ key: "modules.training.routines.new" })}
    </ButtonLink>
  );
}

/** Before there is any routine: what one is, and the way to the first. */
function NoRoutines() {
  const say = useTrainingText();
  return (
    <div className="card max-w-140 p-6">
      <h2 className="text-xl">{say({ key: "modules.training.routines.empty" })}</h2>
      <p className="mt-1">{say({ key: "modules.training.routines.empty.about" })}</p>
      <NewRoutine className="mt-2" />
    </div>
  );
}
