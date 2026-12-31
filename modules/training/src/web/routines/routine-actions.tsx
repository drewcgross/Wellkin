import { ActionMenu, Button, ButtonLink } from "@wellkin/core/web";
import { Pencil, Undo2 } from "lucide-react";
import { editRoutinePath } from "../paths.ts";
import { type TrainingText, useTrainingText } from "../training-text.ts";
import { type Made, MakeCopy } from "./make-copy.tsx";
import type { Routine } from "./routines-query.ts";
import { useRetirement } from "./use-retirement.ts";

/**
 * What the user can do with a routine: Make a copy of any that has steps; Edit their own, and
 * retire it behind ⋯. A retired one of theirs offers Restore instead of both. Neither asks first,
 * as each undoes the other.
 */
export function RoutineActions({
  routine,
  onCopied,
  onFocusLeft,
}: {
  routine: Routine;
  /** The copy was made while the routine was still open. */
  onCopied: (made: Made) => void;
  /** What had focus is going: something that stays must take it. */
  onFocusLeft: () => void;
}) {
  const say = useTrainingText();
  const retirement = useRetirement(routine, onFocusLeft);
  const isOwn = routine.origin === "private";
  const isRetired = routine.retiredAt !== null;
  return (
    // The narrowest phones have room for every action only without the icons.
    <div className="flex shrink-0 flex-wrap items-center gap-2 @max-[327px]:gap-1 @max-[327px]:[&_a_svg]:hidden @max-[327px]:[&_button:not([aria-haspopup])_svg]:hidden">
      {routine.steps.length > 0 && (
        <MakeCopy routine={routine} onCopied={onCopied} onFocusLeft={onFocusLeft} />
      )}
      {isOwn && isRetired && (
        <Button
          variant="secondary"
          aria-disabled={retirement.isPending}
          onClick={retirement.restore}
        >
          <Undo2 aria-hidden className="size-5" />
          {say({ key: "modules.training.restore" })}
        </Button>
      )}
      {isOwn && !isRetired && (
        <>
          <ButtonLink variant="secondary" to={editRoutinePath(routine.id)}>
            <Pencil aria-hidden className="size-5" />
            {say({ key: "modules.training.routines.edit" })}
          </ButtonLink>
          <ActionMenu
            label={{ key: "modules.training.routines.actions" } satisfies TrainingText}
            items={[
              {
                label: { key: "modules.training.retire" } satisfies TrainingText,
                onSelect: retirement.retire,
                destructive: true,
              },
            ]}
          />
        </>
      )}
    </div>
  );
}
