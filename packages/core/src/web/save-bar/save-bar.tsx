import { CircleAlert, CircleCheck, LoaderCircle } from "lucide-react";
import { type ReactNode, useState } from "react";
import { flushSync } from "react-dom";
import { ErrorCode } from "../../capability/result.ts";
import type { TextDescriptor } from "../../text/translator.ts";
import { Button } from "../button/button.tsx";
import { cn } from "../cn.ts";
import { useText } from "../text/text.tsx";
import { errorToastText } from "../toast/error-toast-text.ts";

/** Why the last save failed, and how to recover when Try again won't help. */
export interface SaveFailure {
  message: TextDescriptor;
  /**
   * Set when the item changed elsewhere: the way forward is Discard and reload, not Try again. It
   * drops the draft and shows the newer version; until it's chosen the form keeps the draft.
   */
  onReload?: (() => void) | undefined;
}

/**
 * The failure a save's error `code` shows in its bar. A conflict says the changes weren't saved
 * and that reloading discards them, and offers Discard and reload through `onReload`.
 */
export function saveFailure(code: ErrorCode, onReload: () => void): SaveFailure {
  return code === ErrorCode.Conflict
    ? { message: { key: "core.saveBar.conflict" }, onReload }
    : { message: errorToastText(code) };
}

export interface SaveBarProps {
  /** The form differs from what is saved. */
  dirty: boolean;
  saving: boolean;
  /**
   * What the last save confirmed, such as "Preferences saved". Shown until the form first changes,
   * and not again if the change is undone by hand: the confirmation was for that save, not for the
   * form matching it. Null it (a new save, a discard) to start over.
   */
  saved?: TextDescriptor | null | undefined;
  /** The last save failed: shown until the next save or a discard. */
  failure?: SaveFailure | null | undefined;
  /** Puts the form back to what is saved. */
  onDiscard: () => void;
  /**
   * A secondary change staged like any other, such as clearing the form's preferences: a quiet
   * text action (a link-style button) at the bar's left, apart from Discard and Save, which only
   * edits the draft and is saved with Save.
   */
  secondary?: ReactNode;
}

/**
 * The foot of a form that edits what is saved, such as a My account tab. Its left says where the
 * form stands: nothing while unchanged, then "Unsaved changes", "Saving changes…", the save's
 * confirmation, or why it failed. Discard and Save sit on its right, enabled only when there is
 * something to discard or save; after a failure Save reads Try again. When the item changed
 * elsewhere both give way to Discard and reload: Discard alone would drop the draft too, but leave
 * the stale version to save over; once chosen, focus moves to the form's first field, to carry on
 * editing the version now shown. Save submits the form it sits in. A `secondary` action sits at
 * the left, before the status, and gives way while a save has failed.
 */
export function SaveBar({ dirty, saving, saved, failure, onDiscard, secondary }: SaveBarProps) {
  const text = useText();
  // Whether the form has changed since `saved` was confirmed, for as long as it stays confirmed.
  const [editedSince, setEditedSince] = useState(false);
  if (saved && dirty && !editedSince) setEditedSince(true);
  if (!saved && editedSince) setEditedSince(false);
  const failed = !saving && failure ? failure : null;
  const reload = failed?.onReload;
  const confirmed = !saving && !failed && !dirty && !editedSince ? saved : null;

  let status: TextDescriptor | null = null;
  if (saving) status = { key: "core.saveBar.saving" };
  else if (failed) status = failed.message;
  else if (dirty) status = { key: "core.saveBar.unsaved" };
  else if (confirmed) status = confirmed;

  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-end gap-3 rounded-b-lg p-4",
        failed ? "bg-error-subtle" : !saving && dirty ? "bg-warning-subtle" : "bg-surface",
      )}
    >
      <div className="mr-auto flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1">
        {/* Gives way to a failure, whose message and recovery hold the bar. */}
        {!failed && secondary}
        <p
          role="status"
          className={cn("flex min-w-0 items-start gap-2 font-semibold", failed && "text-error")}
        >
          {failed && <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0" />}
          {confirmed && <CircleCheck aria-hidden className="text-success mt-0.5 size-5 shrink-0" />}
          {status && text(status)}
        </p>
      </div>
      <div className="flex flex-wrap justify-end gap-3">
        {reload ? (
          <Button
            onClick={(event) => {
              // The button goes with the conflict, so focus moves on once the form shows the reload.
              const { form } = event.currentTarget;
              flushSync(reload);
              if (form) firstField(form)?.focus();
            }}
          >
            {text({ key: "core.actions.discardAndReload" })}
          </Button>
        ) : (
          <>
            <Button variant="secondary" disabled={!dirty || saving} onClick={onDiscard}>
              {text({ key: "core.actions.discard" })}
            </Button>
            <Button type="submit" disabled={!dirty || saving}>
              {saving && <LoaderCircle aria-hidden className="size-5 animate-spin" />}
              {text({
                key: saving
                  ? "core.actions.saving"
                  : failed
                    ? "core.actions.tryAgain"
                    : "core.actions.save",
              })}
            </Button>
          </>
        )}
      </div>
    </div>
  );
}

/** The form's first field a user can edit; in a group of options, the one chosen. */
function firstField(form: HTMLFormElement): HTMLElement | undefined {
  return [...form.elements].find(
    (element): element is HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement =>
      (element instanceof HTMLInputElement ||
        element instanceof HTMLSelectElement ||
        element instanceof HTMLTextAreaElement) &&
      !element.disabled &&
      element.type !== "hidden" &&
      !(element instanceof HTMLInputElement && element.type === "radio" && !element.checked),
  );
}
