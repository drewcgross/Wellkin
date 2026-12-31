import { CircleAlert, CircleCheck, LoaderCircle } from "lucide-react";
import {
  type FocusEvent,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import { ErrorCode } from "../../capability/result.ts";
import type { TextDescriptor } from "../../text/translator.ts";
import { Button } from "../button/button.tsx";
import { cn } from "../cn.ts";
import { useText } from "../text/text.tsx";
import { errorToastText } from "../toast/error-toast-text.ts";

/** Lets an Undo message wrap before its "· Undo"; a bare `{" "}` is a literal. */
const WORD_SPACE = " ";

/** Why the last save failed, and how to recover when Try again won't help. */
export interface SaveFailure {
  message: TextDescriptor;
  /**
   * Set when the item changed elsewhere: the way forward is Discard and reload, not Try again. It
   * drops the draft and shows the newer version; until it's chosen the form keeps the draft.
   */
  onReload?: (() => void) | undefined;
  /**
   * The save can't work as the form stands: only Discard is offered, until the owner clears the
   * failure because something changed.
   */
  isFinal?: true | undefined;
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

/** A change the form just made that the user can take back, such as a step removed. */
export interface SaveBarUndo {
  /** What happened, such as "Push-up removed". */
  message: TextDescriptor;
  onUndo: () => void;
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
  /**
   * The last change, offered back: its message and Undo stand in for "Unsaved changes", which
   * returns once it's null. Gives way to saving and to a failure.
   */
  undo?: SaveBarUndo | null | undefined;
}

/**
 * The foot of a form that edits what is saved, such as a My account tab. Its left says where the
 * form stands: nothing while unchanged, then "Unsaved changes", "Saving changes…", the save's
 * confirmation, or why it failed. Discard and Save sit on its right, enabled only when there is
 * something to discard or save; after a failure Save reads Try again, or goes when the same save
 * can't work. When the item changed
 * elsewhere both give way to Discard and reload: Discard alone would drop the draft too, but leave
 * the stale version to save over; once chosen, focus moves to the form's first field, to carry on
 * editing the version now shown. Save submits the form it sits in. A `secondary` action sits at
 * the left, before the status, and gives way while a save has failed. An `undo` offers back the
 * last change in place of "Unsaved changes". On a phone the bar keeps one row; a failure, or an
 * Undo message longer than two lines, takes its own row above the buttons. When the button in use
 * goes or has nothing left to do, focus moves to what the bar says, or to the form's first field.
 */
export function SaveBar({
  dirty,
  saving,
  saved,
  failure,
  onDiscard,
  secondary,
  undo,
}: SaveBarProps) {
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
  else if (undo) status = undo.message;
  else if (dirty) status = { key: "core.saveBar.unsaved" };
  else if (confirmed) status = confirmed;

  const undoing = !saving && !failed && undo ? undo : null;
  const statusText = status && text(status);
  const { ref, stacked: longUndo } = useStackedOnPhone(undoing ? statusText : null);
  const { message, holding } = useFocusMovesOn();
  // On a phone the status shares one row with the buttons, unless it is a failure or an Undo
  // message too long for two lines there: then it takes its own row, with the buttons below.
  const stacked = !!failed || longUndo;

  return (
    <div
      ref={ref}
      {...holding}
      className={cn(
        "flex items-center justify-end gap-3 rounded-b-lg px-4 py-3 sm:flex-wrap sm:p-4",
        stacked && "flex-wrap",
        failed ? "bg-error-subtle" : !saving && dirty ? "bg-warning-subtle" : "bg-surface",
      )}
    >
      <div
        className={cn(
          "mr-auto flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1",
          stacked && "max-sm:basis-full",
        )}
      >
        {/* Gives way to a failure, whose message and recovery hold the bar. */}
        {!failed && secondary}
        <p
          ref={message}
          role="status"
          tabIndex={-1}
          className={cn(
            "flex min-w-0 items-start gap-2 rounded-md font-semibold",
            failed && "text-error",
          )}
        >
          {failed && <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0" />}
          {confirmed && <CircleCheck aria-hidden className="text-success mt-0.5 size-5 shrink-0" />}
          {undoing ? (
            <span data-undo className="max-sm:text-sm">
              {statusText}
              {WORD_SPACE}
              <span className="whitespace-nowrap">
                <span aria-hidden>·</span>
                {WORD_SPACE}
                {/* Inline in the message; the padding, taken back by the margin, keeps a 44px target. */}
                <Button
                  variant="link"
                  className="-mx-1 -my-3 inline min-h-0 min-w-0 px-1 py-3"
                  onClick={undoing.onUndo}
                >
                  {text({ key: "core.actions.undo" })}
                </Button>
              </span>
            </span>
          ) : (
            statusText
          )}
        </p>
      </div>
      {/* No label wraps: on a phone the status gives way first, then takes its own row. */}
      <div className="flex shrink-0 justify-end gap-3 whitespace-nowrap sm:flex-wrap">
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
            {!failed?.isFinal && (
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
            )}
          </>
        )}
      </div>
    </div>
  );
}

/**
 * Whether an Undo `message` is too long for two lines beside the buttons on a phone, measured in
 * the one-row layout before it paints, again whenever the message or the window's width changes.
 */
function useStackedOnPhone(message: string | null) {
  const ref = useRef<HTMLDivElement>(null);
  const [stackedFor, setStackedFor] = useState<string | null>(null);
  useLayoutEffect(() => {
    const bar = ref.current;
    const shown = bar?.querySelector<HTMLElement>("[data-undo]");
    if (!bar || !shown || message === null || stackedFor === message) return;
    // Wide screens wrap the bar as they need; one row is the phone's.
    if (getComputedStyle(bar).flexWrap !== "nowrap") return;
    const lineHeight = Number.parseFloat(getComputedStyle(shown).lineHeight);
    if (shown.offsetHeight > lineHeight * 2 + 1) setStackedFor(message);
  }, [message, stackedFor]);
  useEffect(() => {
    const remeasure = () => setStackedFor(null);
    window.addEventListener("resize", remeasure);
    return () => window.removeEventListener("resize", remeasure);
  }, []);
  return { ref, stacked: message !== null && stackedFor === message };
}

/**
 * Keeps focus from falling to the page when the button that holds it is disabled or taken away:
 * it moves to the bar's `message`, or to the form's first field when the bar says nothing.
 */
function useFocusMovesOn() {
  const message = useRef<HTMLParagraphElement>(null);
  const held = useRef<HTMLButtonElement | null>(null);
  useLayoutEffect(() => {
    const button = held.current;
    if (button === null || (button.isConnected && !button.disabled)) return;
    held.current = null;
    const { activeElement } = document;
    if (activeElement !== button && activeElement !== document.body) return;
    const form = message.current?.closest("form");
    const next = message.current?.textContent ? message.current : form && firstField(form);
    next?.focus();
  });
  return {
    message,
    holding: {
      onFocus: ({ target }: FocusEvent) => {
        held.current = target instanceof HTMLButtonElement ? target : null;
      },
      // Not heard when rendering takes the button away, which leaves it for the effect.
      onBlur: () => {
        held.current = null;
      },
    },
  };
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
