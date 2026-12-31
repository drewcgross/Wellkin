import { Button, ButtonLink, NoMatch, useText } from "@wellkin/core/web";
import { CircleAlert, Plus } from "lucide-react";
import { NEW_ROUTINE_PATH } from "../paths.ts";
import { type TrainingText, useTrainingText } from "../training-text.ts";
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
  /** The user has routines of their own, and nothing but Show retired is needed to see them. */
  isOnlyRetired: boolean;
  onShowRetired: () => void;
  onClear: () => void;
}) {
  const say = useTrainingText();
  if (isOnlyRetired) {
    return (
      <div className="flex flex-col items-start gap-3 px-1">
        <p>{say({ key: "modules.training.routines.allRetired" })}</p>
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

/** Starts a routine of the user's own. */
export function NewRoutine({ className }: { className?: string }) {
  const say = useTrainingText();
  return (
    <ButtonLink variant="link" to={NEW_ROUTINE_PATH} className={className}>
      <Plus aria-hidden className="size-4" />
      {say({ key: "modules.training.routines.new" })}
    </ButtonLink>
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
