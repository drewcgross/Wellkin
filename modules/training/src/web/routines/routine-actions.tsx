import { ActionMenu, Button, ButtonLink, ConfirmDialog } from "@wellkin/core/web";
import { Pencil, Undo2 } from "lucide-react";
import { useRef, useState } from "react";
import { RetiredFromGroups, useGroupsUsing } from "../groups-using-routine.tsx";
import { type TrainingText, useTrainingText } from "../training-text.ts";
import { type Made, MakeCopy } from "./make-copy.tsx";
import { useRoutineScope } from "./routine-scope.tsx";
import type { Routine } from "./routines-query.ts";
import { useRetirement } from "./use-retirement.ts";

/**
 * What the user can do with a routine: Make a copy of any that has steps; Edit their own, and
 * retire it behind ⋯. A retired one of theirs offers Restore instead of both. Neither asks first,
 * as each undoes the other. An administrator edits, retires and restores Wellkin's instead, without
 * copying them, and Retire asks first, as it takes the routine from everyone.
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
  const { system, changes, editPath } = useRoutineScope();
  const menu = useRef<HTMLButtonElement | null>(null);
  const [isRetiring, setRetiring] = useState(false);
  const inGroups = useGroupsUsing(routine.id, isRetiring);
  const isChanged = changes(routine);
  const isRetired = routine.retiredAt !== null;
  return (
    // The narrowest phones have room for every action only without the icons.
    <div className="flex shrink-0 flex-wrap items-center gap-2 @max-[327px]:gap-1 @max-[327px]:[&_a_svg]:hidden @max-[327px]:[&_button:not([aria-haspopup])_svg]:hidden">
      {!system && routine.steps.length > 0 && (
        <MakeCopy routine={routine} onCopied={onCopied} onFocusLeft={onFocusLeft} />
      )}
      {isChanged && isRetired && (
        <Button
          variant="secondary"
          aria-disabled={retirement.isPending}
          onClick={retirement.restore}
        >
          <Undo2 aria-hidden className="size-5" />
          {say({ key: "modules.training.restore" })}
        </Button>
      )}
      {isChanged && !isRetired && (
        <>
          <ButtonLink variant="secondary" to={editPath(routine.id)}>
            <Pencil aria-hidden className="size-5" />
            {say({ key: "modules.training.routines.edit" })}
          </ButtonLink>
          <ActionMenu
            ref={menu}
            label={{ key: "modules.training.routines.actions" } satisfies TrainingText}
            items={[
              {
                label: { key: "modules.training.retire" } satisfies TrainingText,
                onSelect: system ? () => setRetiring(true) : retirement.retire,
                destructive: true,
              },
            ]}
          />
          <ConfirmDialog
            open={isRetiring}
            onOpenChange={setRetiring}
            returnFocusTo={menu}
            title={
              {
                key: "modules.training.administration.routines.retireTitle",
                values: { name: routine.name },
              } satisfies TrainingText
            }
            description={
              {
                key: "modules.training.administration.routines.retireDescription",
              } satisfies TrainingText
            }
            confirmLabel={{ key: "modules.training.retire" } satisfies TrainingText}
            confirmDisabled={inGroups.isPending}
            onConfirm={retirement.retire}
          >
            <RetiredFromGroups query={inGroups} />
          </ConfirmDialog>
        </>
      )}
    </div>
  );
}
