import { Identifier } from "@wellkin/core/web";
import type { Entry } from "./entries-query.ts";
import { EntryStatusLabel } from "./entry-status-label.tsx";
import { PRESENTATION_NAMES } from "./presentation-name.ts";
import { useContentText } from "./content-text.ts";

export interface EntryFactsProps {
  /** The entry's owner's display name, already rendered. */
  ownerName: string;
  entry: Entry;
  /** The live version's number, to show its wording; null to leave it out. */
  liveVersion: number | null;
}

/**
 * What a content entry is and what it reads now, for the editor and the view-only entry: its key,
 * status, then its owner, key group and presentation type, each labelled; below a divider, its
 * default wording and live wording. Wording is plain text, never markup.
 */
export function EntryFacts({ ownerName, entry, liveVersion }: EntryFactsProps) {
  const say = useContentText();
  return (
    <>
      <div className="border-border flex flex-col gap-2 border-b pb-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Identifier>{entry.key}</Identifier>
          <EntryStatusLabel customized={entry.customized} />
        </div>
        <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 text-sm">
          <dt className="text-text-muted">{say({ key: "system.content.editor.owner" })}</dt>
          <dd>{ownerName}</dd>
          <dt className="text-text-muted">{say({ key: "system.content.entries.keyGroup" })}</dt>
          <dd className="break-all">{entry.group}</dd>
          <dt className="text-text-muted">{say({ key: "system.content.entries.presentation" })}</dt>
          <dd>{say(PRESENTATION_NAMES[entry.presentation])}</dd>
        </dl>
        {entry.runtimeDescription && (
          <p className="text-text-muted text-sm">
            {say({
              key: "system.content.runtime",
              values: { description: entry.runtimeDescription },
            })}
          </p>
        )}
      </div>
      <Wording heading={say({ key: "system.content.editor.defaultWording" })}>
        {entry.defaultWording}
      </Wording>
      {liveVersion !== null && (
        <Wording
          heading={say({
            key: "system.content.editor.liveWording",
            values: { number: String(liveVersion) },
          })}
        >
          {entry.liveWording}
        </Wording>
      )}
    </>
  );
}

/**
 * One wording under its heading, as quoted text: read-only, so nothing about it looks like a
 * field, and it stands apart from the wording being edited.
 */
export function Wording({ heading, children }: { heading: string; children: string }) {
  return (
    <div className="flex flex-col gap-1">
      <h3 className="text-text-muted text-sm font-semibold">{heading}</h3>
      <p className="border-border-strong border-s-2 ps-3 whitespace-pre-wrap">{children}</p>
    </div>
  );
}
