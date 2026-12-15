import { DialogPart, NotificationKind, Presentation, type TextDescriptor } from "@wellkin/core";
import { Button, ConfirmDialog, FormField, toast, useText } from "@wellkin/core/web";
import { Volume2 } from "lucide-react";
import { useId, useRef, useState } from "react";
import { EntryButton } from "./entry-button.tsx";
import type { Entry } from "./entries-query.ts";
import { type ContentText, useContentText } from "./content-text.ts";

/** `entry` with its parameters' sample values, as the page would render it. */
const descriptorOf = (entry: Entry): TextDescriptor => ({
  key: entry.key,
  values: Object.fromEntries(entry.parameters.map(({ name, sample }) => [name, sample ?? name])),
});

interface HiddenEntryProps {
  entry: Entry;
  /** Every content entry of the owner, to assemble a dialog from its dialog group. */
  entries: readonly Entry[];
  onEdit: (key: string) => void;
  /** Told the key while the entry is pointed at or focused, and null once it isn't. */
  onPoint: (key: string | null) => void;
}

/**
 * One content entry the owner's pages show only in certain states, as it reads in the dock's
 * wording, opening the editor, with Show it beside it to show it in its real presentation.
 * Showing one never runs anything it would follow from. A validation message or screen-reader
 * text shows in the dock until Hide it.
 */
export function HiddenEntry({ entry, entries, onEdit, onPoint }: HiddenEntryProps) {
  const text = useText();
  const say = useContentText();
  const shownId = useId();
  const revealedId = useId();
  const showButton = useRef<HTMLButtonElement>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const descriptor = descriptorOf(entry);
  const shown = text(descriptor);
  const inline =
    entry.presentation === Presentation.ValidationMessage ||
    entry.presentation === Presentation.ScreenReaderText;

  const show = () => {
    if (entry.presentation === Presentation.Notification) {
      // Raised as the app raises it, rendered in the dock's wording wherever the toaster sits.
      if (entry.notification?.kind === NotificationKind.Error) {
        toast.error(descriptor, { render: text });
      } else toast.success(descriptor, { render: text });
    } else if (entry.presentation === Presentation.Dialog) setDialogOpen(true);
    else setRevealed((current) => !current);
  };

  return (
    <li className="flex flex-col gap-2">
      <div className="flex items-start gap-2">
        <EntryButton
          entryKey={entry.key}
          shown={shown}
          shownId={shownId}
          onEdit={onEdit}
          onPoint={onPoint}
        />
        <Button
          ref={showButton}
          variant="secondary"
          onClick={show}
          aria-describedby={shownId}
          {...(inline ? { "aria-expanded": revealed, "aria-controls": revealedId } : {})}
          className="shrink-0 px-3 text-sm"
        >
          {say({
            key:
              inline && revealed
                ? "system.content.alsoShow.hideIt"
                : "system.content.alsoShow.showIt",
          })}
        </Button>
      </div>
      {inline && (
        <div id={revealedId} hidden={!revealed}>
          {revealed && entry.presentation === Presentation.ValidationMessage && (
            <FormField
              label={{ key: "system.content.alsoShow.exampleField" } satisfies ContentText}
              error={descriptor}
              className="bg-bg rounded-lg p-3"
            />
          )}
          {revealed && entry.presentation === Presentation.ScreenReaderText && (
            <ScreenReaderText shown={shown} />
          )}
        </div>
      )}
      {entry.presentation === Presentation.Dialog && (
        <ConfirmDialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          returnFocusTo={showButton}
          {...dialogOf(entry, entries)}
          // Shown to judge its wording: confirming only closes it.
          onConfirm={() => undefined}
        />
      )}
    </li>
  );
}

/**
 * The dialog `entry` belongs to, assembled from its dialog group: `entry` in its own part, and
 * the group's first entry in each other part. A second action is the dialog's cancel.
 */
function dialogOf(entry: Entry, entries: readonly Entry[]) {
  const group = entries.filter(({ dialog }) => dialog?.group === entry.dialog?.group);
  const part = (wanted: DialogPart) => {
    const own = entry.dialog?.part === wanted ? entry : undefined;
    const first = own ?? group.find(({ dialog }) => dialog?.part === wanted) ?? entry;
    return descriptorOf(first);
  };
  const actions = group.filter(({ dialog }) => dialog?.part === DialogPart.Action);
  const cancel = actions[1];
  return {
    title: part(DialogPart.Title),
    description: part(DialogPart.Description),
    confirmLabel: descriptorOf(actions[0] ?? entry),
    cancelLabel: cancel && descriptorOf(cancel),
  };
}

/** Text only a screen reader announces, shown visibly, with read-aloud where the browser can. */
function ScreenReaderText({ shown }: { shown: string }) {
  const say = useContentText();
  const canSpeak = "speechSynthesis" in window;
  const name = say({ key: "system.content.alsoShow.screenReaderText" });
  return (
    <section aria-label={name} className="bg-bg flex flex-col gap-2 rounded-lg p-3">
      <p>{shown}</p>
      {canSpeak && (
        <Button
          variant="link"
          className="self-start"
          onClick={() => {
            window.speechSynthesis.cancel();
            window.speechSynthesis.speak(new SpeechSynthesisUtterance(shown));
          }}
        >
          <Volume2 aria-hidden className="size-5" />
          {say({ key: "system.content.alsoShow.readAloud" })}
        </Button>
      )}
    </section>
  );
}
