import {
  Button,
  DelayedSpinner,
  type GroupDisclosure,
  GroupedList,
  NoMatch,
  PillToggle,
  ResultsCount,
  SearchField,
  useText,
} from "@wellkin/core/web";
import { CircleAlert } from "lucide-react";
import { useRef } from "react";
import type { SavedEquipment } from "../equipment-query.ts";
import { type TrainingText, useTrainingText } from "../training-text.ts";
import type { ListPlace } from "./list-place.ts";
import { ChosenFilters } from "./routine-chosen-filters.tsx";
import {
  type FacetDisclosure,
  FiltersPanel,
  FiltersSheet,
  RoutineFilterControls,
} from "./routine-filter-panel.tsx";
import { activitiesOf, filterRoutines, filtersOn } from "./routine-filters.ts";
import { byGroup, findRoutines } from "./routine-listing.ts";
import { RoutineRow } from "./routine-row.tsx";
import type { RoutineSummary } from "./routines-query.ts";
import type { RoutineShow, RoutinesView } from "./routines-view.ts";
import { useOneColumn } from "./use-narrow-page.ts";

const SHOW = [
  { value: "all", label: { key: "modules.training.routines.show.all" } satisfies TrainingText },
  { value: "yours", label: { key: "modules.training.routines.show.yours" } satisfies TrainingText },
] as const satisfies readonly { value: RoutineShow; label: TrainingText }[];

/**
 * The routines to look through: search by name, All or the user's own, and the filters, then the
 * routines under their headings, the user's unfinished ones last. The filters stand beside the
 * list where there is room, and open over it where there isn't; above it either way is what is
 * chosen, how many routines that leaves, and how many it hides because they don't say enough.
 * While the filters need the user's equipment and it isn't known, only the results wait for it.
 * Every routine is listed alike: nothing suggests one is recommended.
 */
export function RoutineList({
  routines,
  view,
  groups: disclosure,
  facets,
  place,
  equipment,
}: {
  routines: readonly RoutineSummary[];
  view: RoutinesView;
  groups: GroupDisclosure;
  facets: FacetDisclosure;
  place: ListPlace;
  /** The user's equipment, its data undefined while it loads or when it couldn't be loaded. */
  equipment: {
    data: SavedEquipment | undefined;
    isError: boolean;
    refetch: () => unknown;
  };
}) {
  const say = useTrainingText();
  const oneColumn = useOneColumn();
  const count = useRef<HTMLDivElement>(null);
  if (routines.length === 0) return <NoRoutines />;
  const { search, show, filters, changeSearch, changeShow, clear, linkTo } = view;
  const activities = activitiesOf(routines);
  const available = equipment.data?.available;
  // Nothing is listed as fitting before it is known to.
  const unknown = filters.fits && available === undefined;
  const failed = unknown && equipment.isError;
  const on = filtersOn(filters);
  const { shown, hidden } = filterRoutines(
    findRoutines(routines, { search, show }),
    filters,
    available,
  );
  const groups = byGroup(shown);
  // In the order listed, whichever groups are closed: previous and next follow it.
  const results = groups.flatMap(({ items }) => items.map(({ id }) => id));
  const countOf = (many: number) =>
    say({ key: "modules.training.routines.count", values: { count: many } });
  const counted = unknown
    ? ""
    : [
        countOf(results.length),
        ...(hidden.equipment > 0
          ? [
              say({
                key: "modules.training.routines.filters.hidden.equipment",
                values: { count: String(hidden.equipment) },
              }),
            ]
          : []),
      ].join(" · ");
  // What clears a filter goes with it, so the count keeps the user's place.
  const keepPlace = () => count.current?.focus();
  const controls = (
    <RoutineFilterControls
      filters={filters}
      onChange={view.changeFilters}
      activities={activities}
      available={available}
      facets={facets}
    />
  );
  return (
    <div className="flex items-start gap-6">
      {!oneColumn && <FiltersPanel>{controls}</FiltersPanel>}
      <div className="@container max-w-224 min-w-0 flex-1">
        <section
          ref={place.list}
          tabIndex={-1}
          aria-label={say({ key: "modules.training.routines" })}
          className="card flex flex-col gap-3 p-3 outline-none sm:p-5"
        >
          <div role="search" className="flex flex-col gap-3 xl:flex-row xl:items-center xl:gap-4">
            <div className="xl:w-75">
              <SearchField
                label={{ key: "modules.training.routines.search" } satisfies TrainingText}
                value={search}
                onChange={changeSearch}
              />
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
                  <FiltersSheet
                    on={on}
                    results={failed ? say(EQUIPMENT_FAILED) : counted}
                    onClear={view.clearFilters}
                  >
                    {controls}
                  </FiltersSheet>
                </div>
              )}
            </div>
          </div>
          <ChosenFilters
            filters={filters}
            onChange={view.changeFilters}
            activities={activities}
            onNoneLeft={keepPlace}
          />
          {/* Stays for the focus it takes, whatever there is to count. */}
          <div ref={count} tabIndex={-1} className="outline-none">
            <ResultsCount
              onClearFilters={
                on > 0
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
              groups={groups.map(({ group, items }) => ({
                key: group,
                heading: say({ key: `modules.training.routines.group.${group}` }),
                count: items.length,
                countLabel: countOf(items.length),
                children: items.map((routine) => (
                  <RoutineRow
                    key={routine.id}
                    routine={routine}
                    link={linkTo(routine.id, results)}
                    markYours={show === "all"}
                    available={available}
                  />
                )),
              }))}
            />
          ) : show === "yours" && search.trim() === "" && on === 0 ? (
            <p className="text-text-muted px-1">
              {say({ key: "modules.training.routines.noneYours" })}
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

/** Before there is any routine: what one is. */
function NoRoutines() {
  const say = useTrainingText();
  return (
    <div className="card max-w-140 p-6">
      <h2 className="text-xl">{say({ key: "modules.training.routines.empty" })}</h2>
      <p className="mt-1">{say({ key: "modules.training.routines.empty.about" })}</p>
    </div>
  );
}
