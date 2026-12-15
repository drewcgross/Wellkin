import { type DescriptorOf, DialogPart, Presentation, type TextDescriptor } from "@wellkin/core";
import { Button, ConfirmDialog, FormField, toast, useText } from "@wellkin/core/web";
import { Volume2 } from "lucide-react";
import { useId, useRef, useState } from "react";
import type { ContentMessages } from "../../messages.ts";
import type { Entry } from "./entries-query.ts";

type ContentText = DescriptorOf<ContentMessages>;

// Text that shows only in certain states, by presentation type, in this order. Page text is
// what the page shows already.
const SHOWN_LATER = [
  [Presentation.Notification, { key: "system.content.alsoShow.notifications" }],
  [Presentation.Dialog, { key: "system.content.alsoShow.dialogs" }],
  [Presentation.ValidationMessage, { key: "system.content.alsoShow.validationMessages" }],
  [Presentation.ScreenReaderText, { key: "system.content.alsoShow.screenReaderText" }],
] as const satisfies readonly (readonly [Entry["presentation"], ContentText])[];

/** `entry` with its parameters' sample values, as the page would render it. */
const descriptorOf = (entry: Entry): TextDescriptor => ({
  key: entry.key,
  values: Object.fromEntries(entry.parameters.map(({ name, sample }) => [name, sample ?? name])),
});

/**
 * What the owner's pages can also show, listed from its content entries' metadata: its
 * notifications, dialogs, validation messages and screen-reader text, each in the dock's
 * wording, to edit or to show in its real presentation. Showing one never runs anything it
 * would follow from.
 */
export function CanAlsoShow({
  entries,
  onEdit,
}: {
  entries: readonly Entry[];
  onEdit: (key: string) => void;
}) {
  const text = useText();
  const say = (descriptor: ContentText) => text(descriptor);
  const headingId = useId();
  const groups = SHOWN_LATER.flatMap(([presentation, name]) => {
    const items = entries.filter((entry) => entry.presentation === presentation);
    return items.length === 0 ? [] : [{ presentation, name, items }];
  });

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-2">
      <h3 id={headingId} className="font-semibold">
        {say({ key: "system.content.alsoShow.title" })}
      </h3>
      {groups.length === 0 && (
        <p className="text-text-muted">{say({ key: "system.content.alsoShow.none" })}</p>
      )}
      {groups.map(({ presentation, name, items }) => (
        <details key={presentation} className="group">
          <summary className="hover:bg-selected/50 flex min-h-11 cursor-pointer items-center rounded-md px-3">
            {say(name)}
          </summary>
          <ul className="flex flex-col gap-2 pt-1">
            {items.map((entry) => (
              <HiddenEntry key={entry.key} entry={entry} entries={entries} onEdit={onEdit} />
            ))}
          </ul>
        </details>
      ))}
    </section>
  );
}

interface HiddenEntryProps {
  entry: Entry;
  entries: readonly Entry[];
  onEdit: (key: string) => void;
}

/** One entry as it reads, opening the editor, with Show it beside it. */
function HiddenEntry({ entry, entries, onEdit }: HiddenEntryProps) {
  const text = useText();
  const say = (descriptor: ContentText) => text(descriptor);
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
      // The toaster sits outside the dock's wording; the toast renders in the dock's.
      toast.success(descriptor, { render: text });
    } else if (entry.presentation === Presentation.Dialog) setDialogOpen(true);
    else setRevealed((current) => !current);
  };

  return (
    <li className="flex flex-col gap-2">
      <div className="flex items-start gap-2">
        <button
          type="button"
          onClick={() => onEdit(entry.key)}
          className="hover:bg-selected/50 flex min-h-11 min-w-0 flex-1 flex-col items-start rounded-md px-3 py-2 text-left"
        >
          <span id={shownId} className="font-semibold">
            {shown}
          </span>
          <span className="text-text-muted text-sm break-all">{entry.key}</span>
        </button>
        <Button
          ref={showButton}
          variant="secondary"
          onClick={show}
          aria-describedby={shownId}
          {...(inline ? { "aria-expanded": revealed, "aria-controls": revealedId } : {})}
          className="shrink-0 px-3"
        >
          {say({ key: "system.content.alsoShow.showIt" })}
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
  const text = useText();
  const say = (descriptor: ContentText) => text(descriptor);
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
