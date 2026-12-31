import { Button, ButtonLink, NoMatch, useText } from "@wellkin/core/web";
import { CircleAlert, Plus } from "lucide-react";
import { type TrainingText, useTrainingText } from "../training-text.ts";
import { useRoutineScope } from "./routine-scope.tsx";
import type { RoutineShow } from "./routines-view.ts";

// What stands in the routines' place when there are none to list, and the way on from there.

export const EQUIPMENT_FAILED = {
  key: "modules.training.routines.filters.equipment.loadFailed",
} as const satisfies TrainingText;

/** In the results' place: what fits can't be told without the user's equipment. */
export function EquipmentFailed({ onTryAgain }: { onTryAgain: () => void }) {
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

/** None is left of those there are: all retired, none in this view, or none that match. */
export function NoneLeft({
  show,
  isNarrow,
  isOnlyRetired,
  onShowRetired,
  onClear,
}: {
  show: RoutineShow;
  /** The search or a filter hides some. */
  isNarrow: boolean;
  /** There are routines to change here, and nothing but Show retired is needed to see them. */
  isOnlyRetired: boolean;
  onShowRetired: () => void;
  onClear: () => void;
}) {
  const say = useTrainingText();
  const { system } = useRoutineScope();
  if (isOnlyRetired) {
    return (
      <div className="flex flex-col items-start gap-3 px-1">
        <p>
          {say({
            key: system
              ? "modules.training.administration.routines.allRetired"
              : "modules.training.routines.allRetired",
          })}
        </p>
        <Button variant="secondary" onClick={onShowRetired}>
          {say({ key: "modules.training.routines.showRetired" })}
        </Button>
      </div>
    );
  }
  if (show === "all" || isNarrow) {
    return (
      <NoMatch message={say({ key: "modules.training.routines.noMatch" })} onClear={onClear} />
    );
  }
  return (
    <p className="text-text-muted px-1">
      {say({
        key:
          show === "yours"
            ? "modules.training.routines.noneYours"
            : "modules.training.routines.noFavourites",
      })}
    </p>
  );
}

/**
 * Starts a routine. When they have as many as they can, it can't be used, and
 * `fullNote` is the id of the `RoutinesFull` that says why.
 */
export function NewRoutine({ className, fullNote }: { className?: string; fullNote?: string }) {
  const say = useTrainingText();
  const { newPath } = useRoutineScope();
  const content = (
    <>
      <Plus aria-hidden className="size-4" />
      {say({ key: "modules.training.routines.new" })}
    </>
  );
  return fullNote === undefined ? (
    <ButtonLink variant="link" to={newPath} className={className}>
      {content}
    </ButtonLink>
  ) : (
    <Button variant="link" disabled aria-describedby={fullNote} className={className}>
      {content}
    </Button>
  );
}

/** Why New routine can't be used, in words beside it: a disabled button can't be hovered by touch. */
export function RoutinesFull({ id }: { id: string }) {
  const say = useTrainingText();
  return (
    <p id={id} className="text-text-muted px-1 text-sm sm:px-0 sm:text-right">
      {say({ key: "modules.training.routines.full" })}
    </p>
  );
}

/** Before there is any routine: what one is, and the way to the first. */
export function NoRoutines() {
  const say = useTrainingText();
  return (
    <div className="card max-w-140 p-6">
      <h2 className="text-xl">{say({ key: "modules.training.routines.empty" })}</h2>
      <p className="mt-1">{say({ key: "modules.training.routines.empty.about" })}</p>
      <NewRoutine className="mt-2" />
    </div>
  );
}
