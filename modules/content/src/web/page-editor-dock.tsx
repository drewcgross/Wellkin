import { useQuery } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import { Button, ConfirmDialog, ContextualPanel, useText } from "@wellkin/core/web";
import { ArrowLeft, CircleAlert, LoaderCircle, MousePointerClick } from "lucide-react";
import { type RefObject, useCallback, useId, useRef, useState } from "react";
import { useHighlightOnPage } from "./highlight-on-page.ts";
import { ContentList } from "./content-list.tsx";
import { DockDraftChooser } from "./dock-draft-chooser.tsx";
import { entriesQuery } from "./entries-query.ts";
import { EntryEditor } from "./entry-editor.tsx";
import { OtherOwners } from "./other-owners.tsx";
import { ownersQuery } from "./owners-query.ts";
import { PublishDialog } from "./publish-dialog.tsx";
import { type DockDraft, type DockSession, usePageEditor } from "./page-editor.tsx";
import { keyAt, usePickFromPage } from "./pick-from-page.ts";
import { PAGE_EDITOR_UI, useTextOnPage } from "./text-on-page.ts";
import { VersionState } from "../version-terms.ts";
import { VersionStateLabel } from "./version-state-label.tsx";
import { type ContentText, useContentText } from "./content-text.ts";

/**
 * The page editor dock beside the page. First the draft to choose or create, under the owner it
 * edits, before anything can be edited; then one card naming the owner and the draft, with ways to
 * change or publish it, over the owner's content entries, by presentation type, each edited with
 * the shared entry editor and saved to the draft. Other owners' entries on the page are listed
 * read-only, with a switch to their owner.
 */
export function PageEditorDock({ session }: { session: DockSession }) {
  const text = useText();
  const say = useContentText();
  const client = useClient();
  const { close, choose, switchTo, rendered, pending } = usePageEditor();
  const onPage = useTextOnPage(rendered);
  const heading = useRef<HTMLHeadingElement>(null);
  // Confirming the warning also closes it; only Keep editing (or Esc) stays.
  const proceeding = useRef(false);
  const owners = useQuery(ownersQuery(client));
  const ownerKey = owners.data?.items.find(({ owner }) => owner === session.owner)?.name;
  const ownerName = ownerKey ? text({ key: ownerKey }) : session.owner;

  return (
    <ContextualPanel
      {...{ [PAGE_EDITOR_UI]: "" }}
      heading={{ key: "system.content.dock.title" } satisfies ContentText}
      // Once a draft is chosen, its card names the owner with it.
      subject={
        session.draft
          ? undefined
          : say({ key: "system.content.dock.owner", values: { owner: ownerName } })
      }
      closeLabel={{ key: "system.content.dock.close" } satisfies ContentText}
      onClose={close}
      headingRef={heading}
    >
      {session.draft ? (
        <DraftContent
          owner={session.owner}
          ownerName={ownerName}
          draft={session.draft}
          onPage={onPage}
          heading={heading}
          onChangeDraft={() => choose(null)}
        />
      ) : (
        <>
          <DockDraftChooser owner={session.owner} ownerName={ownerName} onChoose={choose} />
          <OtherOwners owner={session.owner} onPage={onPage} picked={null} onSwitch={switchTo} />
        </>
      )}
      <ConfirmDialog
        open={pending !== null}
        onOpenChange={(open) => {
          if (!open && !proceeding.current) pending?.stay();
          proceeding.current = false;
        }}
        returnFocusTo={heading}
        title={{ key: "system.content.dock.unsavedTitle" } satisfies ContentText}
        description={{ key: "system.content.dock.unsavedDescription" } satisfies ContentText}
        confirmLabel={{ key: "system.content.dock.discard" } satisfies ContentText}
        cancelLabel={{ key: "system.content.dock.keepEditing" } satisfies ContentText}
        onConfirm={() => {
          proceeding.current = true;
          pending?.proceed();
        }}
      />
    </ContextualPanel>
  );
}

interface DraftContentProps {
  owner: string;
  ownerName: string;
  draft: DockDraft;
  /** Each content entry on the page, of every owner, with the text it shows there. */
  onPage: ReadonlyMap<string, string>;
  onChangeDraft: () => void;
  /** The dock's heading, for focus once an edit is discarded and the editor is gone. */
  heading: RefObject<HTMLHeadingElement | null>;
}

/**
 * The chosen draft, with a way to change it or publish it, and the owner's content entries to
 * edit in it. The entry pointed at in the list, or edited, is outlined on the page.
 */
function DraftContent({
  owner,
  ownerName,
  draft,
  onPage,
  onChangeDraft,
  heading,
}: DraftContentProps) {
  const say = useContentText();
  const client = useClient();
  const { setUnsaved, rendered, switchTo } = usePageEditor();
  const entries = useQuery(entriesQuery(client, draft.id));
  const [editing, setEditing] = useState<string | null>(null);
  const [pointed, setPointed] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [picked, setPicked] = useState<{ key: string | null } | null>(null);
  usePickFromPage(picking, {
    onPick: (target) => {
      const key = keyAt(target, rendered(), owner);
      setPicking(false);
      const own = entries.data?.items.some((item) => item.key === key) ?? false;
      setPicked(own ? null : { key });
      if (own) setEditing(key);
    },
    onCancel: () => setPicking(false),
  });
  const editorId = useId();
  const entry = entries.data?.items.find(({ key }) => key === editing);
  useHighlightOnPage(entry ? entry.key : pointed, rendered);
  const startEditing = (key: string) => {
    setPointed(null);
    setEditing(key);
  };
  // Mirrors what the editor reports to the page editor, so going back can ask first.
  const [dirty, setDirty] = useState(false);
  const stopEditing = () => {
    setUnsaved(false);
    setDirty(false);
    setEditing(null);
  };
  const reportUnsaved = useCallback(
    (unsaved: boolean) => {
      setDirty(unsaved);
      setUnsaved(unsaved);
    },
    [setUnsaved, setDirty],
  );
  const [askingBack, setAskingBack] = useState(false);
  const back = useRef<HTMLButtonElement>(null);
  const returnTo = useRef<HTMLElement | null>(null);
  const goBack = () => {
    if (!dirty) return stopEditing();
    returnTo.current = back.current;
    setAskingBack(true);
  };

  return (
    <>
      <div className="border-border bg-bg flex flex-col gap-1 rounded-lg border px-4 py-3">
        <p className="text-text-muted text-sm">
          {say({ key: "system.content.dock.owner", values: { owner: ownerName } })}
        </p>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-semibold">
            {say({ key: "system.content.dock.editing", values: { number: String(draft.number) } })}
          </p>
          <VersionStateLabel state={VersionState.Draft} />
        </div>
        {draft.description !== null && (
          <p className="text-text-muted text-sm">{draft.description}</p>
        )}
        {!entry && (
          <div className="border-border mt-2 flex flex-wrap gap-x-6 border-t pt-1">
            <Button variant="link" className="text-sm" onClick={onChangeDraft}>
              {say({ key: "system.content.dock.changeDraft" })}
            </Button>
            <Button variant="link" className="text-sm" onClick={() => setPublishing(true)}>
              {say({ key: "system.content.publish.action" })}
            </Button>
          </div>
        )}
      </div>
      {publishing && (
        <PublishDialog
          draft={draft}
          ownerName={ownerName}
          onClose={() => setPublishing(false)}
          onPublished={() => onChangeDraft()}
        />
      )}
      {entries.isPending && (
        <div role="status" aria-label={say({ key: "system.content.dock.loading" })}>
          <LoaderCircle aria-hidden className="size-6 animate-spin" />
        </div>
      )}
      {entries.isError && (
        <p role="alert" className="text-error flex items-center gap-2">
          <CircleAlert aria-hidden className="size-5" />
          {say({ key: "system.content.dock.loadFailed" })}
        </p>
      )}
      {entries.data && entry && (
        <section aria-labelledby={editorId} className="flex flex-col gap-4">
          <div className="flex items-center gap-1">
            <Button
              variant="link"
              className="text-text-muted hover:text-text -ms-2 px-2"
              ref={back}
              aria-label={say({ key: "system.content.dock.back" })}
              onClick={goBack}
            >
              <ArrowLeft aria-hidden className="size-5" />
            </Button>
            <h3 id={editorId} className="text-text-strong text-xl font-bold">
              {say({ key: "system.content.editor.title" })}
            </h3>
          </div>
          <EntryEditor
            key={entry.key}
            draft={draft}
            liveVersion={entries.data.liveVersion}
            ownerName={ownerName}
            entry={entry}
            onUnsavedChange={reportUnsaved}
            onDone={stopEditing}
          />
        </section>
      )}
      {entries.data && !entry && (
        <div className="flex flex-col gap-1">
          <Button
            variant="secondary"
            className="text-primary text-sm"
            aria-pressed={picking}
            onClick={() => {
              setPicked(null);
              setPicking(!picking);
            }}
          >
            <MousePointerClick aria-hidden className="size-4" />
            {say({ key: "system.content.dock.pick" })}
          </Button>
          <p role="status" className="text-text-muted text-sm">
            {picking && say({ key: "system.content.dock.picking" })}
            {picked?.key === null && say({ key: "system.content.dock.pickedNothing" })}
          </p>
        </div>
      )}
      {entries.data && !entry && (
        <ContentList
          owner={owner}
          entries={entries.data.items}
          onPage={onPage}
          onEdit={startEditing}
          onPoint={setPointed}
        />
      )}
      {!entry && (
        <OtherOwners
          owner={owner}
          onPage={onPage}
          picked={picked?.key ?? null}
          onSwitch={switchTo}
        />
      )}
      {/* Outside the editor, so it outlives the editor it discards. */}
      <ConfirmDialog
        open={askingBack}
        onOpenChange={setAskingBack}
        returnFocusTo={returnTo}
        title={{ key: "system.content.dock.unsavedTitle" } satisfies ContentText}
        description={{ key: "system.content.dock.unsavedDescription" } satisfies ContentText}
        confirmLabel={{ key: "system.content.dock.discard" } satisfies ContentText}
        cancelLabel={{ key: "system.content.dock.keepEditing" } satisfies ContentText}
        onConfirm={() => {
          returnTo.current = heading.current;
          stopEditing();
        }}
      />
    </>
  );
}
