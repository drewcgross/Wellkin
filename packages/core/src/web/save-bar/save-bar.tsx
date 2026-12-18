import { LoaderCircle } from "lucide-react";
import { Button } from "../button/button.tsx";
import { useText } from "../text/text.tsx";

export interface SaveBarProps {
  /** The form differs from what is saved. */
  dirty: boolean;
  saving: boolean;
  /** Puts the form back to what is saved. */
  onDiscard: () => void;
}

/**
 * The foot of a form that edits what is saved, such as a My account tab: "Unsaved changes" while
 * the form differs from what is saved, then Discard and Save, each enabled only then. Save submits
 * the form it sits in.
 */
export function SaveBar({ dirty, saving, onDiscard }: SaveBarProps) {
  const text = useText();
  return (
    <div
      className={`flex items-center justify-end gap-3 rounded-b-lg p-4 ${dirty ? "bg-warning-subtle" : "bg-surface"}`}
    >
      <p role="status" className="mr-auto font-semibold">
        {dirty && text({ key: "core.saveBar.unsaved" })}
      </p>
      <Button variant="secondary" disabled={!dirty || saving} onClick={onDiscard}>
        {text({ key: "core.actions.discard" })}
      </Button>
      <Button type="submit" disabled={!dirty || saving}>
        {saving && <LoaderCircle aria-hidden className="size-5 animate-spin" />}
        {text({ key: saving ? "core.actions.saving" : "core.actions.save" })}
      </Button>
    </div>
  );
}
