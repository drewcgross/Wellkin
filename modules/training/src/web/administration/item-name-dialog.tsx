import { Button, Dialog, type FieldErrors, FormField, useText } from "@wellkin/core/web";
import { LoaderCircle } from "lucide-react";
import { useState } from "react";
import { MAX_ITEM_NAME } from "../../vocabulary/administered-vocabularies.ts";
import type { TrainingText } from "../training-text.ts";

export interface ItemNameDialogProps {
  /** The dialog's heading, already rendered. */
  title: string;
  initial: string;
  submitLabel: TrainingText;
  pending: boolean;
  /** The name's error from the last save, until the name changes. */
  error: FieldErrors[string];
  onSubmit: (name: string) => void;
  onClose: () => void;
}

/**
 * A dialog with a vocabulary item's name, checked for blankness and length before it is sent.
 * Closing it with a changed name asks first; Cancel discards at once.
 */
export function ItemNameDialog({
  title,
  initial,
  submitLabel,
  pending,
  error,
  onSubmit,
  onClose,
}: ItemNameDialogProps) {
  const text = useText();
  const [name, setName] = useState(initial);
  const [checked, setChecked] = useState(false);
  const [sent, setSent] = useState<string | null>(null);
  const trimmed = name.trim();
  const problem: TrainingText | undefined =
    trimmed === ""
      ? { key: "modules.training.administration.name.blank" }
      : Array.from(trimmed).length > MAX_ITEM_NAME
        ? {
            key: "modules.training.administration.name.tooLong",
            values: { max: String(MAX_ITEM_NAME) },
          }
        : undefined;
  const shown = checked ? (problem ?? (sent === name ? error : undefined)) : undefined;
  const changed = name !== initial;
  return (
    <Dialog title={title} onClose={onClose} unsaved={changed && !pending}>
      <form
        noValidate
        className="flex flex-col gap-6"
        onSubmit={(event) => {
          event.preventDefault();
          setChecked(true);
          if (problem) return;
          if (!changed) {
            onClose();
            return;
          }
          setSent(name);
          onSubmit(trimmed);
        }}
      >
        <FormField
          label={{ key: "modules.training.administration.name" } satisfies TrainingText}
          autoComplete="off"
          value={name}
          error={shown}
          onChange={(event) => setName(event.target.value)}
        />
        <div className="border-border flex flex-wrap justify-end gap-3 border-t pt-6">
          <Button variant="secondary" onClick={onClose}>
            {text({ key: "core.actions.cancel" })}
          </Button>
          <Button type="submit" disabled={pending}>
            {pending && <LoaderCircle aria-hidden className="size-5 animate-spin" />}
            {text(submitLabel)}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
