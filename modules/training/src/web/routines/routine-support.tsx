import { Button, TextLink } from "@wellkin/core/web";
import { type MouseEvent, type Ref, useState } from "react";
import { isMissing } from "../../routine/routine-equipment.ts";
import type { Available } from "../equipment-query.ts";
import { MuscleFigure, Swatch } from "../muscle-figure.tsx";
import { PersonalTags } from "../personal-tags.tsx";
import { EQUIPMENT_PATH } from "../paths.ts";
import { useTrainingText } from "../training-text.ts";
import { exercisesText, listOf } from "../names-text.ts";
import { useRoutineScope } from "./routine-scope.tsx";
import type { Routine } from "./routines-query.ts";
import { listFromMusclesOf, listWith } from "./routines-view.ts";
import { muscleName, needNote, needText } from "./summary-text.ts";

/**
 * The muscles a routine works, the equipment it needs and the user's tags on it, beside its steps or
 * after them. Muscles and equipment are worked out from its exercises, and what an exercise doesn't say is said to be missing. An administrator has no tags on Wellkin's.
 */
export function RoutineSupport({
  routine,
  available,
  onFindRoutines,
  onFindByMuscle,
  ref,
}: {
  routine: Routine;
  available: Available | undefined;
  onFindRoutines: () => void;
  onFindByMuscle: () => void;
  ref: Ref<HTMLElement>;
}) {
  const say = useTrainingText();
  const { system } = useRoutineScope();
  const nameOf = (id: string) =>
    routine.exercises.find((exercise) => exercise.id === id)?.name ??
    say({ key: "modules.training.routines.exercise.removed" });
  return (
    <section
      // Takes focus from the header's way to it.
      ref={ref}
      tabIndex={-1}
      aria-labelledby="routine-support"
      className="card flex scroll-mt-4 flex-col gap-3 p-4 outline-none sm:p-5 xl:w-86 xl:shrink-0"
    >
      <h3 id="routine-support" className="text-lg">
        {say({ key: "modules.training.routines.support" })}
      </h3>
      <div className="flex flex-col gap-3 sm:max-xl:grid sm:max-xl:grid-cols-2 sm:max-xl:gap-8">
        <Muscles routine={routine} nameOf={nameOf} onFindByMuscle={onFindByMuscle} />
        <div className="flex flex-col gap-3">
          <Equipment
            equipment={routine.equipment}
            available={available}
            nameOf={nameOf}
            onFindRoutines={onFindRoutines}
          />
          {!system && (
            <dl className="border-border border-t pt-3">
              <PersonalTags kind="routine" id={routine.id} />
            </dl>
          )}
        </div>
      </div>
    </section>
  );
}

/** In its place for a routine with no exercises, which has only the user's tags to show there. */
export function RoutineTags({ id }: { id: string }) {
  const say = useTrainingText();
  return (
    <section
      aria-label={say({ key: "modules.training.tags" })}
      className="card p-4 sm:p-5 xl:w-86 xl:shrink-0"
    >
      <dl>
        <PersonalTags kind="routine" id={id} />
      </dl>
    </section>
  );
}

type NameOf = (exerciseId: string) => string;

/** `leave`, unless the link opens in another tab: that leaves this one's place in the list alone. */
const leaving = (leave: () => void) => (event: MouseEvent) => {
  if (!(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)) leave();
};

function Muscles({
  routine,
  nameOf,
  onFindByMuscle,
}: {
  routine: Routine;
  nameOf: NameOf;
  onFindByMuscle: () => void;
}) {
  const say = useTrainingText();
  const { listPath } = useRoutineScope();
  const { muscles, exerciseCount } = routine;
  const { stretches, secondary, unspecified } = muscles;
  const primary = muscles.primary.map(({ id }) => id);
  if (primary.length + secondary.length === 0) {
    return (
      <p className="text-text-muted">
        {say({ key: "modules.training.variations.musclesUnspecified" })}
      </p>
    );
  }
  return (
    <div className="flex flex-col gap-3">
      <div className="flex justify-center gap-5" aria-hidden>
        <MuscleFigure side="front" worked={{ primary, secondary }} size="routine" />
        <MuscleFigure side="back" worked={{ primary, secondary }} size="routine" />
      </div>
      <Worked
        kind="primary"
        label={say({
          key: stretches
            ? "modules.training.routines.support.stretches"
            : "modules.training.muscles.primary",
        })}
        ids={primary}
      />
      <Worked
        kind="secondary"
        label={say({ key: "modules.training.muscles.secondary" })}
        ids={secondary}
      />
      {unspecified.length > 0 && (
        <p className="text-text-muted text-sm">
          {say({
            key: "modules.training.routines.support.musclesUnspecified",
            values: {
              unspecified: unspecified.length,
              total: String(exerciseCount),
              exercises: exercisesText(unspecified.map(nameOf)),
            },
          })}
        </p>
      )}
      {/* A stretch isn't counted in sets worked. */}
      {primary.length > 0 && (
        <div className="flex flex-col items-start">
          {!stretches && <SetsByMuscle primary={muscles.primary} />}
          <TextLink {...listFromMusclesOf(listPath, routine.id)} onClick={leaving(onFindByMuscle)}>
            {say({ key: "modules.training.routines.byMuscle.find" })}
          </TextLink>
        </div>
      )}
    </div>
  );
}

/** One line of the figure's legend, its muscles listed: what the figure says to a screen reader. */
function Worked({
  kind,
  label,
  ids,
}: {
  kind: "primary" | "secondary";
  label: string;
  ids: readonly string[];
}) {
  if (ids.length === 0) return null;
  return (
    <div className="flex gap-2">
      <span className="pt-1.25">
        <Swatch kind={kind} />
      </span>
      <div className="min-w-0">
        <p className="font-semibold">{label}</p>
        <p className="text-sm">{listOf(ids.map(muscleName))}</p>
      </div>
    </div>
  );
}

function SetsByMuscle({ primary }: { primary: Routine["muscles"]["primary"] }) {
  const say = useTrainingText();
  const [open, setOpen] = useState(false);
  const counted = primary.filter(({ sets }) => sets > 0);
  if (counted.length === 0) return null;
  return (
    <>
      <Button variant="link" aria-expanded={open} onClick={() => setOpen(!open)}>
        {say({
          key: open
            ? "modules.training.routines.support.hideSets"
            : "modules.training.routines.support.sets",
        })}
      </Button>
      {open && (
        <div className="w-full pb-2">
          <MuscleSets primary={counted} />
        </div>
      )}
    </>
  );
}

/** How many working sets each muscle has, in the order given: none is said of one without any. */
export function MuscleSets({
  primary,
  hasCounts = true,
  className = "text-sm",
}: {
  primary: Routine["muscles"]["primary"];
  /** Without them where the sets aren't work to count, as when stretching. */
  hasCounts?: boolean;
  /** The size of its text, and how it lays its rows out where they aren't one column. */
  className?: string;
}) {
  const say = useTrainingText();
  return (
    <ul className={className}>
      {primary.map(({ id, sets }) => (
        <li key={id} className="flex flex-wrap justify-between gap-x-2 py-0.5">
          <span className="min-w-0 font-semibold break-words">{muscleName(id)}</span>
          {hasCounts && sets > 0 && (
            <span className="text-text-muted whitespace-nowrap tabular-nums">
              {say({ key: "modules.training.routines.sets.total", values: { count: sets } })}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}

/** What the routine needs, each once, and how the user's equipment meets it where that is known. */
function Equipment({
  equipment: { needs, unspecified },
  available,
  nameOf,
  onFindRoutines,
}: {
  equipment: Routine["equipment"];
  available: Available | undefined;
  nameOf: NameOf;
  onFindRoutines: () => void;
}) {
  const say = useTrainingText();
  const { system, listPath } = useRoutineScope();
  const notSetUp = !system && available?.kind === "notSetUp" && needs.length > 0;
  const missing = available !== undefined && needs.some((need) => isMissing(need, available));
  return (
    <dl className="border-border border-t pt-3 sm:max-xl:border-t-0 sm:max-xl:pt-0">
      <dt className="text-text-muted text-sm">
        {say({ key: "modules.training.detail.equipment" })}
      </dt>
      {needs.map((need) => {
        const note = needNote(need, available, nameOf, say);
        return (
          <dd key={need.alternatives.map(({ id }) => id).join()} className="pt-1">
            <span className="font-semibold">{needText(need, say)}</span>
            {note !== null && <span className="text-text-muted block text-sm">{note}</span>}
          </dd>
        );
      })}
      {needs.length === 0 && unspecified.length === 0 && (
        <dd className="pt-1 font-semibold">{say({ key: "modules.training.equipment.none" })}</dd>
      )}
      {unspecified.length > 0 && (
        <dd className="pt-1 text-sm">
          {say({ key: "modules.training.routines.equipment.someUnspecified" })}
        </dd>
      )}
      {(missing || notSetUp) && (
        <dd className="flex flex-col items-start">
          <TextLink to={EQUIPMENT_PATH}>
            {say({
              key: missing
                ? "modules.training.routines.equipment.update"
                : "modules.training.catalogue.listEquipment",
            })}
          </TextLink>
          {missing && (
            <TextLink {...listWith(listPath, { fits: true })} onClick={leaving(onFindRoutines)}>
              {say({ key: "modules.training.routines.equipment.findFitting" })}
            </TextLink>
          )}
        </dd>
      )}
    </dl>
  );
}
