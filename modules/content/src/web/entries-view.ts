import { Presentation, type PresentationType } from "@wellkin/core";
import type { Entry } from "./entries-query.ts";

/** What narrows a version's content entries; every part applies together. */
export interface EntriesFilter {
  /** Matched against each entry's wording and key. */
  search: string;
  /** A key group, or "" for all. */
  group: string;
  presentation: PresentationType | "";
  customizedOnly: boolean;
}

export const NO_FILTER: EntriesFilter = {
  search: "",
  group: "",
  presentation: "",
  customizedOnly: false,
};

/** The entries page as an address holds it: the list's filter, and the content entry open over it. */
export interface EntriesView {
  filter: EntriesFilter;
  /** The open content entry's key, or null with none open. */
  entry: string | null;
}

export const PRESENTATIONS: readonly PresentationType[] = Object.values(Presentation);

const SEARCH = "search";
const GROUP = "group";
const TYPE = "type";
/** Present as `customized=only` when only customized entries show. */
const CUSTOMIZED = "customized";
const ONLY = "only";
const ENTRY = "entry";

/** The presentation type a value names; "" (all types) for anything else. */
export const presentationFrom = (value: string | null): PresentationType | "" =>
  PRESENTATIONS.find((type) => type === value) ?? "";

/**
 * The view an address describes. The search may enter it, as it holds wording and keys, never
 * anything about the administrator. A key group the version doesn't have, or a value the page
 * doesn't know, leaves that filter off.
 */
export function viewOfAddress(address: string, groups: readonly string[]): EntriesView {
  const params = new URLSearchParams(address);
  return {
    filter: {
      search: params.get(SEARCH) ?? "",
      group: groups.find((group) => group === params.get(GROUP)) ?? "",
      presentation: presentationFrom(params.get(TYPE)),
      customizedOnly: params.get(CUSTOMIZED) === ONLY,
    },
    entry: params.get(ENTRY) || null,
  };
}

/** The address of `view`, leaving out each filter at its default. */
export function addressOfView({ filter, entry }: EntriesView): string {
  const params = new URLSearchParams();
  const parts: [string, string][] = [
    [SEARCH, filter.search],
    [GROUP, filter.group],
    [TYPE, filter.presentation],
    [CUSTOMIZED, filter.customizedOnly ? ONLY : ""],
    [ENTRY, entry ?? ""],
  ];
  for (const [name, value] of parts) if (value !== "") params.set(name, value);
  const written = params.toString();
  return written === "" ? "" : `?${written}`;
}

/** The entries `filter` lets through. */
export function filtered(
  items: readonly Entry[],
  { search, group, presentation, customizedOnly }: EntriesFilter,
): Entry[] {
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
