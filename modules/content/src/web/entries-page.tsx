import { useQuery } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import {
  Breadcrumb,
  Button,
  FormField,
  Identifier,
  ItemRow,
  ItemTable,
  NarrowPlace,
  PageLoad,
  type PageQuery,
  Select,
  Sheet,
  useText,
} from "@wellkin/core/web";
import { Lock } from "lucide-react";
import { useId, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router";
import { type Entry, entriesQuery, type UnusedCustomization } from "./entries-query.ts";
import { EntryEditor } from "./entry-editor.tsx";
import { InvalidLabel } from "./entry-status-label.tsx";
import { EntryView } from "./entry-view.tsx";
import {
  addressOfView,
  type EntriesFilter,
  filtered,
  PRESENTATIONS,
  presentationFrom,
  viewOfAddress,
} from "./entries-view.ts";
import { ownersQuery } from "./owners-query.ts";
import { PRESENTATION_NAMES } from "./presentation-name.ts";
import { usePreview } from "./preview.tsx";
import { VersionState } from "../version-terms.ts";
import { VersionStateLabel } from "./version-state-label.tsx";
import type { Version } from "./versions-query.ts";
import { type ContentText, useContentText } from "./content-text.ts";

/**
 * A version's content entries at `/system/content/<owner>/<version id>`: every entry of the owner,
 * wording first and key second, searchable by either and filtered by key group, presentation type
 * and customized only. Choosing an entry opens the shared entry editor over the list in a draft; a
 * live or past version is view-only, so its entries open to be read. The search, the filters and
 * the open entry are in the address, so back, reload and a shared link find the page as it was.
 * Preview version shows the owner's pages with the version's wording.
 */
export function EntriesPage() {
  const params = useParams();
  const owner = params.owner ?? "";
  const client = useClient();
  const owners = useQuery(ownersQuery(client));
  const entries = useQuery(entriesQuery(client, params.version ?? ""));
  const listed = owners.data?.items.find((item) => item.owner === owner);
  const page: PageQuery<{
    name: string;
    version: Version;
    liveVersion: number | null;
    items: readonly Entry[];
    unused: readonly UnusedCustomization[];
  }> =
    owners.status === "success" && entries.status === "success" && listed
      ? {
          status: "success",
          data: { name: listed.name, ...entries.data },
          refetch: () => entries.refetch(),
        }
      : {
          status: owners.isError || entries.isError || owners.isSuccess ? "error" : "pending",
          refetch: () => Promise.all([owners.refetch(), entries.refetch()]),
        };
  return (
    <PageLoad query={page}>
      {({ name, version, liveVersion, items, unused }) => (
        <Entries
          owner={owner}
          ownerNameKey={name}
          version={version}
          liveVersion={liveVersion}
          items={items}
          unused={unused}
        />
      )}
    </PageLoad>
  );
}

interface EntriesProps {
  owner: string;
  ownerNameKey: string;
  version: Version;
  liveVersion: number | null;
  items: readonly Entry[];
  unused: readonly UnusedCustomization[];
}

function Entries({ owner, ownerNameKey, version, liveVersion, items, unused }: EntriesProps) {
  const text = useText();
  const say = useContentText();
  const id = useId();
  const preview = usePreview();
  const location = useLocation();
  const navigate = useNavigate();
  const ownerName = text({ key: ownerNameKey });
  const number = String(version.number);
  const groups = [...new Set(items.map((entry) => entry.group))].toSorted();
  const view = viewOfAddress(location.search, groups);
  // Held here as well as in the address, so typing in the search isn't slowed by navigation.
  const [filter, setFilter] = useState(view.filter);
  const shown = filtered(items, filter);
  const open = items.find((entry) => entry.key === view.entry);
  const addressWith = (entry: string | null) => addressOfView({ filter, entry });
  const change = (next: Partial<EntriesFilter>) => {
    const changed = { ...filter, ...next };
    setFilter(changed);
    void navigate({ search: addressOfView({ filter: changed, entry: null }) }, { replace: true });
  };
  // The open entry's edit isn't saved yet, so Close and Esc ask first. Back isn't guarded: the
  // page editor holds the router's one blocker.
  const [unsaved, setUnsaved] = useState(false);
  // Opened from the list, closing goes back to it, so Back after closing leaves the page rather
  // than landing on the same list again. Opened from a link, there is no list entry to go back to.
  const close = () => {
    setUnsaved(false);
    void (openedFromList(location.state)
      ? navigate(-1)
      : navigate({ search: addressWith(null) }, { replace: true }));
  };
  // Published wording never changes: only a draft's entries can be edited.
  const editable = version.state === VersionState.Draft;

  return (
    <div className="flex max-w-4xl flex-col gap-6">
      <Breadcrumb
        label={{ key: "system.content.breadcrumb" } satisfies ContentText}
        trail={[
          { to: "/system/content", name: say({ key: "system.content.studio" }) },
          { to: `/system/content/${owner}`, name: ownerName },
        ]}
        current={say({ key: "system.content.entries.title", values: { number } })}
      />
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-4">
            <h1 className="text-3xl">
              {say({ key: "system.content.entries.title", values: { number } })}
            </h1>
            <VersionStateLabel state={version.state} />
          </div>
          {version.description && <p className="text-text-muted">{version.description}</p>}
        </div>
        <Button onClick={() => preview.start({ owner: version.owner, version: version.id })}>
          {say({ key: "system.content.entries.preview" })}
        </Button>
      </div>
      {!editable && (
        <p className="bg-bg flex items-start gap-2 rounded-xl px-4 py-3">
          <Lock aria-hidden className="text-text-muted mt-0.5 size-5 shrink-0" />
          {say({ key: "system.content.entries.viewOnly", values: { number } })}
        </p>
      )}
      {/* One row where there is room: the search takes what the filters leave. */}
      <div role="search" className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <div className="min-w-64 grow basis-64">
          <FormField
            type="search"
            labelInside
            label={{ key: "system.content.entries.search" } satisfies ContentText}
            value={filter.search}
            onChange={(event) => change({ search: event.target.value })}
          />
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <label htmlFor={`${id}-group`} className="sr-only">
            {say({ key: "system.content.entries.keyGroup" })}
          </label>
          <Select
            id={`${id}-group`}
            className="w-auto"
            value={filter.group}
            onChange={(event) => change({ group: event.target.value })}
          >
            <option value="">{say({ key: "system.content.entries.allKeyGroups" })}</option>
            {groups.map((group) => (
              <option key={group} value={group}>
                {group}
              </option>
            ))}
          </Select>
          <label htmlFor={`${id}-presentation`} className="sr-only">
            {say({ key: "system.content.entries.presentation" })}
          </label>
          <Select
            id={`${id}-presentation`}
            className="w-auto"
            value={filter.presentation}
            onChange={(event) => change({ presentation: presentationFrom(event.target.value) })}
          >
            <option value="">{say({ key: "system.content.entries.allPresentations" })}</option>
            {PRESENTATIONS.map((type) => (
              <option key={type} value={type}>
                {say(PRESENTATION_NAMES[type])}
              </option>
            ))}
          </Select>
          <label className="flex min-h-11 items-center gap-2">
            <input
              type="checkbox"
              className="accent-primary size-5"
              checked={filter.customizedOnly}
              onChange={(event) => change({ customizedOnly: event.target.checked })}
            />
            {say({ key: "system.content.entries.customizedOnly" })}
          </label>
        </div>
      </div>
      {/* Announced as the search and filters change what is listed. */}
      <p role="status" className="text-text-muted text-sm">
        {shown.length === 0
          ? say({ key: "system.content.entries.noMatch" })
          : say({ key: "system.content.entries.shown", values: { count: shown.length } })}
      </p>
      {shown.length > 0 && <EntriesTable items={shown} addressWith={addressWith} />}
      {unused.length > 0 && <UnusedCustomizations items={unused} />}
      {open && editable && (
        <Sheet
          title={say({ key: "system.content.editor.title" })}
          onClose={close}
          unsaved={unsaved}
        >
          <EntryEditor
            onUnsavedChange={setUnsaved}
            draft={version}
            liveVersion={liveVersion}
            ownerName={ownerName}
            entry={open}
            onDone={close}
          />
        </Sheet>
      )}
      {open && !editable && (
        <Sheet title={say({ key: "system.content.entries.view" })} onClose={close}>
          <EntryView
            version={version}
            liveVersion={liveVersion}
            ownerName={ownerName}
            entry={open}
          />
        </Sheet>
      )}
    </div>
  );
}

/** History state for an entry opened from the list, which closing it goes back to. */
const OPENED_FROM_LIST = { openedFromList: true } as const;

const openedFromList = (state: unknown) =>
  typeof state === "object" && state !== null && "openedFromList" in state;

interface EntriesTableProps {
  items: readonly Entry[];
  /** The page's address, as the list is now, with `entry` open. */
  addressWith: (entry: string) => string;
}

/**
 * Each content entry's wording, which opens it, its key under that, then its type and status:
 * enough to find one. The rest, such as how runtime text is built, is in the entry once opened.
 */
function EntriesTable({ items, addressWith }: EntriesTableProps) {
  const say = useContentText();
  return (
    <ItemTable
      caption={{ key: "system.content.entries.list" } satisfies ContentText}
      nameHeading={{ key: "system.content.entries.content" } satisfies ContentText}
      columns={[
        {
          heading: { key: "system.content.entries.status" } satisfies ContentText,
          fit: true,
          narrow: NarrowPlace.Under,
        },
      ]}
    >
      {items.map((entry) => (
        <ItemRow
          key={entry.key}
          to={{ search: addressWith(entry.key) }}
          state={OPENED_FROM_LIST}
          marked={entry.customized}
          name={entry.wording}
          details={<Identifier>{entry.key}</Identifier>}
          cells={[
            <div
              key="status"
              className="flex flex-col items-start gap-1.5 @max-lg:flex-row @max-lg:flex-wrap @max-lg:items-center @max-lg:gap-x-3"
            >
              <span className="bg-bg text-text-muted inline-flex min-h-7 items-center justify-center rounded-md px-3 text-sm font-semibold whitespace-nowrap @lg:w-full">
                {say(PRESENTATION_NAMES[entry.presentation])}
              </span>
              {entry.customized && (
                <span className="text-primary text-sm font-semibold">
                  {say({ key: "system.content.entries.customized" })}
                </span>
              )}
              {entry.invalid && <InvalidLabel />}
            </div>,
          ]}
        />
      ))}
    </ItemTable>
  );
}

/**
 * The version's customizations of keys its owner no longer has (ADR 0010): listed so nothing is
 * lost silently, but not editable, since no text uses them.
 */
function UnusedCustomizations({ items }: { items: readonly UnusedCustomization[] }) {
  const say = useContentText();
  const id = useId();
  return (
    <section aria-labelledby={`${id}-unused`} className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h2 id={`${id}-unused`} className="text-xl">
          {say({ key: "system.content.unused.title" })}
        </h2>
        <p className="text-text-muted">{say({ key: "system.content.unused.description" })}</p>
      </div>
      <ul className="border-border bg-surface rounded-xl border px-3">
        {items.map(({ key, wording }) => (
          <li key={key} className="border-border border-b px-3 py-3 last:border-b-0">
            <p className="text-text-strong font-bold whitespace-pre-wrap">{wording}</p>
            <Identifier className="block">{key}</Identifier>
          </li>
        ))}
      </ul>
    </section>
  );
}
