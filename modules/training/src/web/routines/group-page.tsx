import { BackLink, PageLoad, type PageQuery, TextLink, useText } from "@wellkin/core/web";
import type { RefObject } from "react";
import { groupMuscles } from "../../routine/group-facts.ts";
import type { Available } from "../equipment-query.ts";
import { MuscleFigure } from "../muscle-figure.tsx";
import { useTrainingText } from "../training-text.ts";
import { groupFacts, groupTimeText } from "./group-text.ts";
import type { ListPlace } from "./list-place.ts";
import { NO_MUSCLES } from "./routine-muscle-filter.ts";
import { RoutineRow } from "./routine-row.tsx";
import type { RoutineGroupItem } from "./routines-query.ts";
import { backToList, type RoutinesView } from "./routines-view.ts";
import { muscleName } from "./summary-text.ts";

/**
 * A group of Wellkin's routines on its own page, in the list's place: what it is, the muscles its
 * routines work between them, and the routines in the group's order, which previous and next then
 * follow. One that is retired, that users don't see for now or that never was reads as not
 * available: which isn't said.
 */
export function GroupPage({
  id,
  query,
  view,
  place,
  available,
  heading,
}: {
  id: string;
  query: PageQuery<{ items: RoutineGroupItem[] }>;
  view: RoutinesView;
  place: ListPlace;
  available: Available | undefined;
  /** The group's name, which takes focus when what had it goes. */
  heading: RefObject<HTMLHeadingElement | null>;
}) {
  const say = useTrainingText();
  return (
    <PageLoad query={query}>
      {({ items }) => {
        const group = items.find((item) => item.id === id);
        return group ? (
          <Opened group={group} view={view} place={place} available={available} heading={heading} />
        ) : (
          <div className="flex flex-col items-start gap-1">
            <h2 className="text-2xl">
              {say({ key: "modules.training.routineGroups.notAvailable" })}
            </h2>
            <TextLink {...view.list}>
              {say({ key: "modules.training.routines.missing.seeAll" })}
            </TextLink>
          </div>
        );
      }}
    </PageLoad>
  );
}

function Opened({
  group,
  view,
  place,
  available,
  heading,
}: {
  group: RoutineGroupItem;
  view: RoutinesView;
  place: ListPlace;
  available: Available | undefined;
  heading: RefObject<HTMLHeadingElement | null>;
}) {
  const say = useTrainingText();
  const text = useText();
  const { name, description, routines } = group;
  const order = routines.map(({ id }) => id);
  return (
    <article
      ref={place.list}
      tabIndex={-1}
      aria-labelledby="group-name"
      className="card @container max-w-224 p-3 outline-none sm:p-5"
    >
      <div className="flex flex-col gap-3 pb-8">
        <BackLink back={backToList(view)} />
        <header className="flex flex-col gap-3">
          <div>
            <h2
              id="group-name"
              ref={heading}
              tabIndex={-1}
              className="text-3xl break-words outline-none"
            >
              {name}
            </h2>
            <p className="text-text-muted">
              {[
                say({ key: "modules.training.filters.origin.system" }),
                ...groupFacts(group, say),
                groupTimeText(routines, { say, text }),
              ].join(" · ")}
            </p>
          </div>
          {description !== null && (
            <p className="max-w-[65ch] text-lg break-words whitespace-pre-line">{description}</p>
          )}
        </header>
        <Muscles routines={routines} />
      </div>
      <ul>
        {routines.map((routine) => (
          <RoutineRow
            key={routine.id}
            routine={routine}
            link={view.linkTo(routine.id, order, group.id)}
            markYours={false}
            available={available}
            chosen={NO_MUSCLES}
          />
        ))}
      </ul>
    </article>
  );
}

/** The muscles the group's routines work between them, and the working sets each is primary for. */
function Muscles({ routines }: Pick<RoutineGroupItem, "routines">) {
  const say = useTrainingText();
  const { stretches, primary, secondary } = groupMuscles(routines.map(({ muscles }) => muscles));
  if (primary.length + secondary.length === 0) {
    return (
      <p className="bg-bg rounded-2xl p-4">
        {say({ key: "modules.training.variations.musclesUnspecified" })}
      </p>
    );
  }
  const worked = { primary: primary.map(({ id }) => id), secondary };
  return (
    <div className="bg-bg flex items-center gap-4 rounded-2xl p-4 sm:gap-8 @max-[327px]:flex-col @max-[327px]:items-stretch">
      <div className="flex shrink-0 justify-center gap-1 sm:gap-2.5">
        <MuscleFigure side="front" size="group" worked={worked} />
        <MuscleFigure side="back" size="group" worked={worked} />
      </div>
      {primary.length > 0 && (
        <div className="min-w-0 flex-1">
          <h3 className="text-text-muted text-sm font-medium">
            {say({
              key: stretches
                ? "modules.training.routineGroups.muscles.stretched"
                : "modules.training.routineGroups.muscles",
            })}
          </h3>
          <ul className="sm:grid sm:grid-cols-2 sm:gap-x-6">
            {primary.map(({ id, sets }) => (
              <li key={id} className="flex flex-wrap justify-between gap-x-2 py-0.5">
                <span className="min-w-0 font-semibold break-words">{muscleName(id)}</span>
                {!stretches && (
                  <span className="text-text-muted whitespace-nowrap tabular-nums">
                    {say({ key: "modules.training.routines.sets.total", values: { count: sets } })}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
