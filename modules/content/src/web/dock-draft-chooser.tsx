import { useInfiniteQuery } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import { Button, Select } from "@wellkin/core/web";
import { CircleAlert, LoaderCircle, Plus } from "lucide-react";
import { useId, useState } from "react";
import { NewDraftDialog } from "./draft-dialogs.tsx";
import type { DockDraft } from "./page-editor.tsx";
import { VersionState } from "../version-terms.ts";
import { type Version, versionsQuery } from "./versions-query.ts";
import { useContentText } from "./content-text.ts";

const dockDraft = ({ id, number, description }: Version): DockDraft => ({
  id,
  number,
  description,
});

export interface DockDraftChooserProps {
  owner: string;
  /** The owner's display name, already rendered. */
  ownerName: string;
  onChoose: (draft: DockDraft) => void;
}

/**
 * Before the dock edits anything: choose one of the owner's drafts, or create one. Opening the
 * dock never creates a draft.
 */
export function DockDraftChooser({ owner, ownerName, onChoose }: DockDraftChooserProps) {
  const say = useContentText();
  const client = useClient();
  const versions = useInfiniteQuery(versionsQuery(client, owner));
  const [chosen, setChosen] = useState("");
  const [creating, setCreating] = useState(false);
  const id = useId();
  // Drafts are the newest numbers, so they come first; a later page holds only older drafts.
  const drafts = (versions.data?.pages.flatMap(({ items }) => items) ?? []).filter(
    ({ state }) => state === VersionState.Draft,
  );
  const picked = drafts.find((draft) => draft.id === chosen);
  const newDraft = (
    <Button variant="secondary" onClick={() => setCreating(true)}>
      <Plus aria-hidden className="size-5" />
      {say({ key: "system.content.newDraft.action" })}
    </Button>
  );

  return (
    <section className="flex flex-col gap-4">
      <p>{say({ key: "system.content.dock.chooseDraft" })}</p>
      {versions.isPending && (
        <div role="status" aria-label={say({ key: "system.content.dock.loading" })}>
          <LoaderCircle aria-hidden className="size-6 animate-spin" />
        </div>
      )}
      {versions.isError && (
        <p role="alert" className="text-error flex items-center gap-2">
          <CircleAlert aria-hidden className="size-5" />
          {say({ key: "system.content.dock.loadFailed" })}
        </p>
      )}
      {versions.isSuccess && drafts.length === 0 && (
        <p className="text-text-muted">{say({ key: "system.content.dock.noDrafts" })}</p>
      )}
      {drafts.length > 0 && (
        <form
          className="flex flex-col gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            if (picked) onChoose(dockDraft(picked));
          }}
        >
          <div className="flex flex-col gap-1">
            <label htmlFor={id} className="font-semibold">
              {say({ key: "system.content.dock.draft" })}
            </label>
            <Select id={id} value={chosen} onChange={(event) => setChosen(event.target.value)}>
              <option value="" disabled>
                {say({ key: "system.content.dock.noDraftChosen" })}
              </option>
              {drafts.map(({ id: draftId, number, description }) => (
                <option key={draftId} value={draftId}>
                  {say(
                    description === null
                      ? {
                          key: "system.content.dock.draftOption",
                          values: { number: String(number) },
                        }
                      : {
                          key: "system.content.dock.draftOptionDescribed",
                          values: { number: String(number), description },
                        },
                  )}
                </option>
              ))}
            </Select>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button type="submit" disabled={!picked}>
              {say({ key: "system.content.dock.useDraft" })}
            </Button>
            {newDraft}
          </div>
        </form>
      )}
      {versions.isSuccess && drafts.length === 0 && <div>{newDraft}</div>}
      {creating && (
        <NewDraftDialog
          owner={owner}
          ownerName={ownerName}
          onClose={() => setCreating(false)}
          onCreated={(created) => onChoose(dockDraft(created))}
        />
      )}
    </section>
  );
}
