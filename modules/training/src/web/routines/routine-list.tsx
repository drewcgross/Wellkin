import {
  type GroupDisclosure,
  GroupedList,
  NoMatch,
  PillToggle,
  ResultsCount,
  SearchField,
} from "@wellkin/core/web";
import { useAvailableEquipment } from "../equipment-query.ts";
import { type TrainingText, useTrainingText } from "../training-text.ts";
import type { ListPlace } from "./list-place.ts";
import { byGroup, findRoutines } from "./routine-listing.ts";
import { RoutineRow } from "./routine-row.tsx";
import type { RoutineSummary } from "./routines-query.ts";
import type { RoutineShow, RoutinesView } from "./routines-view.ts";

const SHOW = [
  { value: "all", label: { key: "modules.training.routines.show.all" } satisfies TrainingText },
  { value: "yours", label: { key: "modules.training.routines.show.yours" } satisfies TrainingText },
] as const satisfies readonly { value: RoutineShow; label: TrainingText }[];

/**
 * The routines to look through: search by name and All or the user's own, then the routines under
 * their headings, the user's unfinished ones last. Every routine is listed alike: nothing suggests
 * one is recommended.
 */
export function RoutineList({
  routines,
  view,
  groups: disclosure,
  place,
}: {
  routines: readonly RoutineSummary[];
  view: RoutinesView;
  groups: GroupDisclosure;
  place: ListPlace;
}) {
  const say = useTrainingText();
  const available = useAvailableEquipment();
  if (routines.length === 0) return <NoRoutines />;
  const { search, show, changeSearch, changeShow, clear, linkTo } = view;
  const groups = byGroup(findRoutines(routines, { search, show }));
  // In the order listed, whichever groups are closed: previous and next follow it.
  const results = groups.flatMap(({ items }) => items.map(({ id }) => id));
  const countOf = (count: number) =>
    say({ key: "modules.training.routines.count", values: { count } });
  return (
    <div className="@container max-w-224">
      <section
        ref={place.list}
        aria-label={say({ key: "modules.training.routines" })}
        className="card flex flex-col gap-3 p-3 sm:p-5"
      >
        <div role="search" className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
          <div className="sm:flex-1 xl:w-75 xl:flex-none">
            <SearchField
              label={{ key: "modules.training.routines.search" } satisfies TrainingText}
              value={search}
              onChange={changeSearch}
            />
          </div>
          <PillToggle
            label={{ key: "modules.training.routines.show" } satisfies TrainingText}
            options={SHOW}
            value={show}
            onChange={changeShow}
          />
        </div>
        <ResultsCount>{countOf(results.length)}</ResultsCount>
        {results.length > 0 ? (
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
        ) : show === "yours" && search.trim() === "" ? (
          <p className="text-text-muted px-1">
            {say({ key: "modules.training.routines.noneYours" })}
          </p>
        ) : (
          <NoMatch message={say({ key: "modules.training.routines.noMatch" })} onClear={clear} />
        )}
      </section>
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
