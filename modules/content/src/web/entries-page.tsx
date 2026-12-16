import { useQuery } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import { Presentation, type PresentationType } from "@wellkin/core";
import {
  Button,
  FormField,
  PageLoad,
  type PageQuery,
  Select,
  Sheet,
  useText,
} from "@wellkin/core/web";
import { ChevronRight, Lock } from "lucide-react";
import { useId, useState } from "react";
import { Link, useParams } from "react-router";
import { type Entry, entriesQuery, type UnusedCustomization } from "./entries-query.ts";
import { EntryEditor } from "./entry-editor.tsx";
import { InvalidLabel } from "./entry-status-label.tsx";
import { EntryView } from "./entry-view.tsx";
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
 * and customized only. Choosing an entry opens the shared entry editor in a draft; a live or past
 * version is view-only, so its entries open to be read. Preview version shows the owner's pages
 * with the version's wording.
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

interface Filter {
  search: string;
  /** A key group, or "" for all. */
  group: string;
  presentation: PresentationType | "";
  customizedOnly: boolean;
}

const NO_FILTER: Filter = { search: "", group: "", presentation: "", customizedOnly: false };

const PRESENTATIONS: readonly PresentationType[] = Object.values(Presentation);

/** The entries the search and filters let through, all of them applying together. */
function filtered(
  items: readonly Entry[],
  { search, group, presentation, customizedOnly }: Filter,
) {
  const needle = search.trim().toLowerCase();
  return items.filter(
    (entry) =>
      (group === "" || entry.group === group) &&
      (presentation === "" || entry.presentation === presentation) &&
      (!customizedOnly || entry.customized) &&
      (needle === "" ||
        entry.wording.toLowerCase().includes(needle) ||
        entry.key.toLowerCase().includes(needle)),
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
  const ownerName = text({ key: ownerNameKey });
  const number = String(version.number);
  const [filter, setFilter] = useState(NO_FILTER);
  const [editing, setEditing] = useState<string | null>(null);
  const groups = [...new Set(items.map((entry) => entry.group))].toSorted();
  const shown = filtered(items, filter);
  const edited = items.find((entry) => entry.key === editing);
  const change = (next: Partial<Filter>) => setFilter({ ...filter, ...next });
  // Published wording never changes: only a draft's entries can be edited.
  const editable = version.state === VersionState.Draft;

  return (
    <div className="flex max-w-4xl flex-col gap-6">
      <nav aria-label={say({ key: "system.content.breadcrumb" })}>
        <ol className="text-primary flex flex-wrap gap-2 font-semibold">
          <li>
            <Link
              to="/system/content"
              className="inline-flex min-h-11 items-center hover:underline"
            >
              {say({ key: "system.content.studio" })}
            </Link>
          </li>
          <li className="flex items-center gap-2">
            <span aria-hidden className="text-text-muted">
              /
            </span>
            <Link
              to={`/system/content/${owner}`}
              className="inline-flex min-h-11 items-center hover:underline"
            >
              {ownerName}
            </Link>
          </li>
          <li aria-current="page" className="text-text-muted flex min-h-11 items-center gap-2">
            <span aria-hidden>/</span>
            {say({ key: "system.content.entries.title", values: { number } })}
          </li>
        </ol>
      </nav>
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
      <div role="search" className="flex flex-col gap-3">
        <FormField
          type="search"
          labelInside
          label={{ key: "system.content.entries.search" } satisfies ContentText}
          value={filter.search}
          onChange={(event) => change({ search: event.target.value })}
        />
        <div className="flex flex-wrap items-center gap-4">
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
          <label className="flex min-h-11 items-center gap-2 font-semibold">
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
      {shown.length > 0 && <EntriesTable items={shown} onEdit={setEditing} />}
      {unused.length > 0 && <UnusedCustomizations items={unused} />}
      {edited && editable && (
        <Sheet title={say({ key: "system.content.editor.title" })} onClose={() => setEditing(null)}>
          <EntryEditor
            draft={version}
            liveVersion={liveVersion}
            ownerName={ownerName}
            entry={edited}
            onDone={() => setEditing(null)}
          />
        </Sheet>
      )}
      {edited && !editable && (
        <Sheet title={say({ key: "system.content.entries.view" })} onClose={() => setEditing(null)}>
          <EntryView
            version={version}
            liveVersion={liveVersion}
            ownerName={ownerName}
            entry={edited}
          />
        </Sheet>
      )}
    </div>
  );
}

function EntriesTable({
  items,
  onEdit,
}: {
  items: readonly Entry[];
  onEdit: (key: string) => void;
}) {
  const say = useContentText();
  const th = "text-text-muted px-3 py-3 text-start font-semibold";
  return (
    <div className="border-border bg-surface rounded-xl border px-3">
      <table className="w-full border-collapse">
        <caption className="sr-only">{say({ key: "system.content.entries.list" })}</caption>
        <thead>
          <tr className="border-border border-b">
            <th scope="col" className={th}>
              {say({ key: "system.content.entries.content" })}
            </th>
            {/* As wide as the widest type label, so every row's label is the same width. */}
            <th scope="col" className={`${th} w-px whitespace-nowrap`}>
              {say({ key: "system.content.entries.status" })}
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map((entry) => (
            <tr
              key={entry.key}
              className="border-border even:bg-selected/25 hover:bg-selected/50 relative border-b last:border-b-0"
            >
              <th scope="row" className="px-3 py-4 text-start font-normal">
                <div className="flex flex-col items-start gap-1.5">
                  {/* The whole row opens the editor; the wording names it. */}
                  <button
                    type="button"
                    className="text-text-strong text-start font-bold after:absolute after:inset-0 hover:underline"
                    onClick={() => onEdit(entry.key)}
                  >
                    {entry.wording}
                  </button>
                  <p className="text-text-muted font-mono text-sm break-all">{entry.key}</p>
                  {entry.runtimeDescription && (
                    <p className="text-text-muted text-sm">
                      {say({
                        key: "system.content.runtime",
                        values: { description: entry.runtimeDescription },
                      })}
                    </p>
                  )}
                </div>
              </th>
              <td className="px-3 py-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex flex-1 flex-col items-start gap-1.5">
                    <span className="bg-bg text-text-muted inline-flex min-h-8 w-full items-center justify-center rounded-md px-3 text-sm font-semibold whitespace-nowrap">
                      {say(PRESENTATION_NAMES[entry.presentation])}
                    </span>
                    {entry.customized && (
                      <span className="text-primary text-sm font-semibold">
                        {say({ key: "system.content.entries.customized" })}
                      </span>
                    )}
                    {entry.invalid && <InvalidLabel />}
                  </div>
                  <ChevronRight aria-hidden className="text-primary size-5 shrink-0" />
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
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
            <p className="text-text-muted font-mono text-sm break-all">{key}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The presentation type a filter option names; "" (all types) for anything else. */
function presentationFrom(value: string): PresentationType | "" {
  return PRESENTATIONS.find((type) => type === value) ?? "";
}
