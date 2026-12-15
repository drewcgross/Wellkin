import type { DescriptorOf } from "@wellkin/core";
import { useText } from "@wellkin/core/web";
import type { ContentMessages } from "../../messages.ts";
import type { Entry } from "./entries-query.ts";
import { EntryFacts, Wording } from "./entry-facts.tsx";

type ContentText = DescriptorOf<ContentMessages>;

export interface EntryViewProps {
  /** The live or past version the entry is in. */
  version: { number: number };
  /** The owner's live version's number; null while the default wording is live. */
  liveVersion: number | null;
  /** The entry's owner's display name, already rendered. */
  ownerName: string;
  entry: Entry;
}

/**
 * A content entry of a published version, view-only: published wording never changes. Shows what
 * the editor shows, without anything to edit.
 */
export function EntryView({ version, liveVersion, ownerName, entry }: EntryViewProps) {
  const text = useText();
  const say = (descriptor: ContentText) => text(descriptor);
  const number = String(version.number);
  return (
    <div className="flex flex-col gap-6">
      <EntryFacts
        ownerName={ownerName}
        entry={entry}
        // The live version's own wording is the version's, shown below.
        liveVersion={liveVersion === version.number ? null : liveVersion}
      />
      <Wording heading={say({ key: "system.content.editor.wording", values: { number } })}>
        {entry.wording}
      </Wording>
    </div>
  );
}
