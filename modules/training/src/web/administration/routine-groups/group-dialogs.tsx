import { Button, ConfirmDialog } from "@wellkin/core/web";
import type { RefObject } from "react";
import { type TrainingText, useTrainingText } from "../../training-text.ts";
import type { Retirement } from "./use-group-retirement.ts";

interface Asked {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  returnFocusTo: RefObject<HTMLElement | null>;
}

/** Retire asks first, as it takes the group from every user. */
export function RetireDialog({
  name,
  onRetire,
  ...asked
}: Asked & { name: string; onRetire: () => void }) {
  return (
    <ConfirmDialog
      {...asked}
      title={
        {
          key: "modules.training.administration.groups.retireTitle",
          values: { name },
        } satisfies TrainingText
      }
      description={
        {
          key: "modules.training.administration.groups.retireDescription",
        } satisfies TrainingText
      }
      confirmLabel={{ key: "modules.training.retire" } satisfies TrainingText}
      onConfirm={onRetire}
    />
  );
}

/** Retire and Restore act on the group as saved, so unsaved changes are settled before either. */
export function SaveFirstDialog({
  first,
  onSave,
  onDiscard,
  ...asked
}: Asked & {
  /** What waits. */
  first: Retirement;
  onSave: () => void;
  onDiscard: () => void;
}) {
  const say = useTrainingText();
  return (
    <ConfirmDialog
      {...asked}
      title={{ key: "modules.training.administration.groups.saveFirst" } satisfies TrainingText}
      description={
        { key: `modules.training.administration.groups.saveFirst.${first}` } satisfies TrainingText
      }
      confirmLabel={
        { key: "modules.training.administration.groups.saveFirst.save" } satisfies TrainingText
      }
      cancelLabel={{ key: "core.unsavedChanges.keepEditing" }}
      onConfirm={onSave}
    >
      <Button variant="link" className="self-start" onClick={onDiscard}>
        {say({ key: "modules.training.administration.groups.saveFirst.discard" })}
      </Button>
    </ConfirmDialog>
  );
}
