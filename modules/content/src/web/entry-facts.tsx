import type { DescriptorOf } from "@wellkin/core";
import { useText } from "@wellkin/core/web";
import type { ContentMessages } from "../../messages.ts";
import type { Entry } from "./entries-query.ts";
import { EntryStatusLabel } from "./entry-status-label.tsx";
import { PRESENTATION_NAMES } from "./presentation-name.ts";

type ContentText = DescriptorOf<ContentMessages>;

export interface EntryFactsProps {
  /** The entry's owner's display name, already rendered. */
  ownerName: string;
  entry: Entry;
  /** The live version's number, to show its wording; null to leave it out. */
  liveVersion: number | null;
}

/**
 * What a content entry is and what it reads now, for the editor and the view-only entry: its key,
 * status, owner, key group and presentation type, then its default wording and live wording.
 * Wording is plain text, never markup.
 */
export function EntryFacts({ ownerName, entry, liveVersion }: EntryFactsProps) {
  const text = useText();
  const say = (descriptor: ContentText) => text(descriptor);
  return (
    <>
      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-text-muted font-mono text-sm break-all">{entry.key}</p>
          <EntryStatusLabel customized={entry.customized} />
        </div>
        <p className="text-text-muted text-sm">
          {say({
            key: "system.content.editor.where",
            values: {
              owner: ownerName,
              group: entry.group,
              presentation: say(PRESENTATION_NAMES[entry.presentation]),
            },
          })}
        </p>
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

/** One wording under its heading, as plain text. */
export function Wording({ heading, children }: { heading: string; children: string }) {
  return (
    <div className="flex flex-col gap-1">
      <h3 className="font-semibold">{heading}</h3>
      <p className="border-border bg-bg rounded-lg border px-3 py-2 whitespace-pre-wrap">
        {children}
      </p>
    </div>
  );
}
