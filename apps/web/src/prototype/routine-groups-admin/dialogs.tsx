/* oxlint-disable -- PROTOTYPE (#331): throwaway, never merged. */
// PROTOTYPE (#331). The questions the editor asks before it retires or restores a group.
import { Button, ConfirmDialog } from "@wellkin/core/web";
import type { RefObject } from "react";
import { t } from "./text.tsx";

interface Asked {
  onClose: () => void;
  returnFocusTo: RefObject<HTMLElement | null>;
}

export function RetireDialog({
  name,
  open,
  onClose,
  returnFocusTo,
  onRetire,
}: Asked & { name: string; open: boolean; onRetire: () => void }) {
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(next) => !next && onClose()}
      returnFocusTo={returnFocusTo}
      title={t(`Retire ${name}?`)}
      description={t(
        "Users will no longer see this group. Its routines stay in the catalogue. Restore it to list it again.",
      )}
      confirmLabel={t("Retire")}
      onConfirm={onRetire}
    />
  );
}

/** Not drawn: the decision is that it asks; the wording and layout are the human's to settle. */
export function SaveFirstDialog({
  first,
  onClose,
  returnFocusTo,
  onSave,
  onDiscard,
}: Asked & { first: "retire" | "restore" | null; onSave: () => void; onDiscard: () => void }) {
  return (
    <ConfirmDialog
      open={first !== null}
      onOpenChange={(next) => !next && onClose()}
      returnFocusTo={returnFocusTo}
      title={t("Save your changes first?")}
      description={t(
        `This group has unsaved changes. Save or discard them before you ${first ?? "retire"} it.`,
      )}
      confirmLabel={t("Save changes")}
      cancelLabel={{ key: "core.unsavedChanges.keepEditing" }}
      onConfirm={onSave}
    >
      <Button variant="link" className="self-start" onClick={onDiscard}>
        Discard changes
      </Button>
    </ConfirmDialog>
  );
}
