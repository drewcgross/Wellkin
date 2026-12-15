import { Presentation, type PresentationType } from "@wellkin/core";
import { ChevronRight } from "lucide-react";
import { type ReactNode, useId } from "react";
import type { Entry } from "./entries-query.ts";
import { EntryButton } from "./entry-button.tsx";
import { HiddenEntry } from "./hidden-entry.tsx";
import { type ContentText, useContentText } from "./content-text.ts";

// What the owner's pages show only in certain states, by presentation type, in this order.
const SHOWN_LATER = [
  [Presentation.Notification, { key: "system.content.alsoShow.notifications" }],
  [Presentation.Dialog, { key: "system.content.alsoShow.dialogs" }],
  [Presentation.ValidationMessage, { key: "system.content.alsoShow.validationMessages" }],
  [Presentation.ScreenReaderText, { key: "system.content.alsoShow.screenReaderText" }],
] as const satisfies readonly (readonly [PresentationType, ContentText])[];

const shownLater = new Set<PresentationType>(SHOWN_LATER.map(([presentation]) => presentation));

export interface ContentListProps {
  /** The owner the dock edits. */
  owner: string;
  /** Every content entry of the owner, in the dock's draft. */
  entries: readonly Entry[];
  /** Each content entry on the page, of every owner, with the text it shows there. */
  onPage: ReadonlyMap<string, string>;
  onEdit: (key: string) => void;
  /** Told the key of the entry pointed at or focused, and null once none is. */
  onPoint: (key: string | null) => void;
}

/**
 * The owner's content entries, grouped by presentation type, each group opening and closing.
 * Page content, open at first, is the page text the page shows now. Notifications, dialogs,
 * validation messages and screen-reader text are listed whether the page shows them or not,
 * from the entries' metadata, each with Show it.
 */
export function ContentList({ owner, entries, onPage, onEdit, onPoint }: ContentListProps) {
  const say = useContentText();
  const onThisPage = entries.flatMap(({ key, presentation }) => {
    const shown = key.startsWith(`${owner}.`) ? onPage.get(key) : undefined;
    return shown === undefined || shownLater.has(presentation) ? [] : [{ key, shown }];
  });
  const groups = SHOWN_LATER.flatMap(([presentation, name]) => {
    const items = entries.filter((entry) => entry.presentation === presentation);
    return items.length === 0 ? [] : [{ presentation, name, items }];
  });

  return (
    <div className="flex flex-col gap-1">
      <Group name={{ key: "system.content.dock.pageContent" }} open>
        {onThisPage.length === 0 ? (
          <li className="text-text-muted px-2 text-sm">
            {say({ key: "system.content.dock.noPageContent" })}
          </li>
        ) : (
          onThisPage.map(({ key, shown }) => (
            <li key={key}>
              <EntryButton entryKey={key} shown={shown} onEdit={onEdit} onPoint={onPoint} />
            </li>
          ))
        )}
      </Group>
      {groups.map(({ presentation, name, items }) => (
        <Group key={presentation} name={name}>
          {items.map((entry) => (
            <HiddenEntry
              key={entry.key}
              entry={entry}
              entries={entries}
              onEdit={onEdit}
              onPoint={onPoint}
            />
          ))}
        </Group>
      ))}
    </div>
  );
}

/** One presentation type's entries under a heading that opens and closes them. */
function Group({
  name,
  open,
  children,
}: {
  name: ContentText;
  open?: boolean;
  children: ReactNode;
}) {
  const say = useContentText();
  const id = useId();
  return (
    <details open={open} aria-labelledby={id} className="group">
      <summary className="hover:bg-selected/50 flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-md px-1 [&::-webkit-details-marker]:hidden">
        <ChevronRight
          aria-hidden
          className="size-4 shrink-0 transition-transform group-open:rotate-90"
        />
        <h3 id={id} className="text-text-strong font-bold">
          {say(name)}
        </h3>
      </summary>
      <ul className="border-border ms-3 flex flex-col gap-1 border-s ps-2 pb-2">{children}</ul>
    </details>
  );
}
