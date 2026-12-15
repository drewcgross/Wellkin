import { useQuery } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import { Button, ConfirmDialog, useText } from "@wellkin/core/web";
import { ArrowLeft, CircleAlert, LoaderCircle, MousePointerClick, X } from "lucide-react";
import { useId, useRef, useState } from "react";
import { useHighlightOnPage } from "./highlight-on-page.ts";
import { ContentList } from "./content-list.tsx";
import { DockDraftChooser } from "./dock-draft-chooser.tsx";
import { entriesQuery } from "./entries-query.ts";
import { EntryEditor } from "./entry-editor.tsx";
import { OtherOwners } from "./other-owners.tsx";
import { ownersQuery } from "./owners-query.ts";
import { PublishSheet } from "./publish-sheet.tsx";
import { type DockDraft, type DockSession, usePageEditor } from "./page-editor.tsx";
import { keyAt, usePickFromPage } from "./pick-from-page.ts";
import { PAGE_EDITOR_UI, useTextOnPage } from "./text-on-page.ts";
import { VersionState } from "../version-terms.ts";
import { VersionStateLabel } from "./version-state-label.tsx";
import { type ContentText, useContentText } from "./content-text.ts";

/**
 * The page editor dock beside the page: the owner and draft it edits, always in view; the draft
 * to choose or create before anything can be edited; then the owner's content entries, by
 * presentation type, each edited with the shared entry editor and saved to the draft, which can
 * be published from here. Other owners' entries on
 * the page are listed read-only, with a switch to their owner.
 */
export function PageEditorDock({ session }: { session: DockSession }) {
  const text = useText();
  const say = useContentText();
  const client = useClient();
  const { close, choose, switchTo, rendered, pending } = usePageEditor();
  const onPage = useTextOnPage(rendered);
  const headingId = useId();
  const heading = useRef<HTMLHeadingElement>(null);
  // Confirming the warning also closes it; only Keep editing (or Esc) stays.
  const proceeding = useRef(false);
  const owners = useQuery(ownersQuery(client));
  const ownerKey = owners.data?.items.find(({ owner }) => owner === session.owner)?.name;
  const ownerName = ownerKey ? text({ key: ownerKey }) : session.owner;

  return (
    <aside
      aria-labelledby={headingId}
      {...{ [PAGE_EDITOR_UI]: "" }}
      className="border-border bg-surface flex w-96 shrink-0 flex-col gap-4 overflow-y-auto border-l p-5"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-col gap-1">
          <h2
            id={headingId}
            ref={heading}
            tabIndex={-1}
            className="text-text-strong text-2xl font-bold"
          >
            {say({ key: "system.content.dock.title" })}
          </h2>
          <p className="text-text-muted">
            {say({ key: "system.content.dock.owner", values: { owner: ownerName } })}
          </p>
        </div>
        <Button
          variant="link"
          className="text-text-muted hover:text-text -mt-1 -mr-3 shrink-0"
          aria-label={say({ key: "system.content.dock.close" })}
          onClick={close}
        >
          <X aria-hidden className="size-5" />
        </Button>
      </div>
      {session.draft ? (
        <DraftContent
          owner={session.owner}
          ownerName={ownerName}
          draft={session.draft}
          onPage={onPage}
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
    </aside>
  );
}

interface DraftContentProps {
  owner: string;
  ownerName: string;
  draft: DockDraft;
  /** Each content entry on the page, of every owner, with the text it shows there. */
  onPage: ReadonlyMap<string, string>;
  onChangeDraft: () => void;
}

/**
 * The chosen draft, with a way to change it or publish it, and the owner's content entries to
 * edit in it. The entry pointed at in the list, or edited, is outlined on the page.
 */
function DraftContent({ owner, ownerName, draft, onPage, onChangeDraft }: DraftContentProps) {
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
  const stopEditing = () => {
    setUnsaved(false);
    setEditing(null);
  };

  return (
    <>
      <div className="flex flex-col gap-1">
        <div className="border-border flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2">
          <p className="font-semibold">
            {say({ key: "system.content.dock.editing", values: { number: String(draft.number) } })}
          </p>
          <VersionStateLabel state={VersionState.Draft} />
        </div>
        {!entry && (
          <div className="flex flex-wrap gap-x-6">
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
        <PublishSheet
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
              aria-label={say({ key: "system.content.dock.back" })}
              onClick={stopEditing}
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
            onUnsavedChange={setUnsaved}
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
    </>
  );
}
