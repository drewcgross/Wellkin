import { useQuery } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import type { DescriptorOf } from "@wellkin/core";
import { Button, ConfirmDialog, useText } from "@wellkin/core/web";
import { CircleAlert, LoaderCircle, MousePointerClick, X } from "lucide-react";
import { useId, useRef, useState } from "react";
import type { ContentMessages } from "../../messages.ts";
import { CanAlsoShow } from "./can-also-show.tsx";
import { DockDraftChooser } from "./dock-draft-chooser.tsx";
import { entriesQuery } from "./entries-query.ts";
import { EntryEditor } from "./entry-editor.tsx";
import { OtherOwners } from "./other-owners.tsx";
import { ownersQuery } from "./owners-query.ts";
import { type DockDraft, type DockSession, usePageEditor } from "./page-editor.tsx";
import { keyAt, usePickFromPage } from "./pick-from-page.ts";
import { PAGE_EDITOR_UI, useTextOnPage } from "./text-on-page.ts";
import { VersionStateLabel } from "./version-state-label.tsx";

type ContentText = DescriptorOf<ContentMessages>;

/**
 * The page editor dock beside the page: the owner and draft it edits, always in view; the draft
 * to choose or create before anything can be edited; then the owner's content entries on the
 * page, each edited with the shared entry editor and saved to the draft. Other owners' entries on
 * the page are listed read-only, with a switch to their owner.
 */
export function PageEditorDock({ session }: { session: DockSession }) {
  const text = useText();
  const say = (descriptor: ContentText) => text(descriptor);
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
      className="border-border bg-surface flex w-96 shrink-0 flex-col gap-6 overflow-y-auto border-l p-6"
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

/** The chosen draft, and the owner's content entries on the page to edit in it. */
function DraftContent({ owner, ownerName, draft, onPage, onChangeDraft }: DraftContentProps) {
  const text = useText();
  const say = (descriptor: ContentText) => text(descriptor);
  const client = useClient();
  const { setUnsaved, rendered, switchTo } = usePageEditor();
  const entries = useQuery(entriesQuery(client, draft.id));
  const [editing, setEditing] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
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
  const listId = useId();
  const entry = entries.data?.items.find(({ key }) => key === editing);
  const stopEditing = () => {
    setUnsaved(false);
    setEditing(null);
  };

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-semibold">
            {say({ key: "system.content.dock.editing", values: { number: String(draft.number) } })}
          </p>
          <VersionStateLabel state="draft" />
        </div>
        {!entry && (
          <Button variant="link" onClick={onChangeDraft}>
            {say({ key: "system.content.dock.changeDraft" })}
          </Button>
        )}
      </div>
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
        <EntryEditor
          key={entry.key}
          draft={draft}
          liveVersion={entries.data.liveVersion}
          ownerName={ownerName}
          entry={entry}
          onUnsavedChange={setUnsaved}
          onDone={stopEditing}
        />
      )}
      {entries.data && !entry && (
        <div className="flex flex-col gap-2">
          <Button
            variant="secondary"
            aria-pressed={picking}
            onClick={() => {
              setPicked(null);
              setPicking(!picking);
            }}
          >
            <MousePointerClick aria-hidden className="size-5" />
            {say({ key: "system.content.dock.pick" })}
          </Button>
          <p role="status" className="text-text-muted text-sm">
            {picking && say({ key: "system.content.dock.picking" })}
            {picked?.key === null && say({ key: "system.content.dock.pickedNothing" })}
          </p>
        </div>
      )}
      {entries.data && !entry && (
        <section aria-labelledby={listId} className="flex flex-col gap-2">
          <h3 id={listId} className="font-semibold">
            {say({ key: "system.content.dock.pageContent" })}
          </h3>
          <PageEntries
            items={entries.data.items.flatMap(({ key }) => {
              const shown = key.startsWith(`${owner}.`) ? onPage.get(key) : undefined;
              return shown === undefined ? [] : [{ key, shown }];
            })}
            onEdit={setEditing}
          />
        </section>
      )}
      {entries.data && !entry && <CanAlsoShow entries={entries.data.items} onEdit={setEditing} />}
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

/** The owner's content entries on the page, as they read there, each opening the editor. */
function PageEntries({
  items,
  onEdit,
}: {
  items: readonly { key: string; shown: string }[];
  onEdit: (key: string) => void;
}) {
  const text = useText();
  if (items.length === 0) {
    return (
      <p className="text-text-muted">
        {text({ key: "system.content.dock.noPageContent" } satisfies ContentText)}
      </p>
    );
  }
  return (
    <ul className="flex flex-col gap-1">
      {items.map(({ key, shown }) => (
        <li key={key}>
          <button
            type="button"
            onClick={() => onEdit(key)}
            className="hover:bg-selected/50 flex min-h-11 w-full flex-col items-start rounded-md px-3 py-2 text-left"
          >
            <span className="font-semibold">{shown}</span>
            <span className="text-text-muted text-sm break-all">{key}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
