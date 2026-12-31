import { ChevronRight } from "lucide-react";
import { type ReactNode, useId, useState } from "react";
import type { coreCatalogue } from "../../text/core-catalogue.ts";
import type { DescriptorOf } from "../../text/translator.ts";
import { useText } from "../text/text.tsx";

type CoreText = DescriptorOf<typeof coreCatalogue>;

/** One group of a grouped list. */
export interface ListGroup {
  /** Stable across searches and filters: a group's expansion is kept by it. */
  key: string;
  /** The group's name, as its heading. */
  heading: string;
  /** How many of its items match, shown muted beside the heading. */
  count: number;
  /** What the count is, already rendered ("12 exercises"), for assistive technology. */
  countLabel: string;
  /** The group's items, each a list item. */
  children: ReactNode;
}

/** Which groups of a grouped list are open, and the way to open or close one. */
export interface GroupDisclosure {
  isOpen: (key: string) => boolean;
  toggle: (key: string) => void;
}

const NONE: ReadonlySet<string> = new Set();

const toggled = (closed: ReadonlySet<string>, key: string): ReadonlySet<string> => {
  const next = new Set(closed);
  if (!next.delete(key)) next.add(key);
  return next;
};

const always = () => true;

/**
 * Collapsible groups for a searched list, all open at first unless `opensAtFirst` says which.
 * While browsing, a group stays as the user leaves it, whatever the filters, and a group a filter
 * empties keeps its state for when it comes back. A search opens every group with a match, so a match is never out of sight; the user
 * may still close one while searching, until the search changes. Clearing the search returns the
 * groups as the user left them before searching. Transient UI state: call it where the list's
 * state lives, which stays mounted while an item opens and when nothing matches.
 */
export function useGroupDisclosure(
  search: string,
  opensAtFirst: (key: string) => boolean = always,
): GroupDisclosure {
  const searching = search.trim() !== "";
  // UI state only: the groups toggled while browsing, and those closed during the current search.
  const [browsing, setBrowsing] = useState(NONE);
  const [during, setDuring] = useState({ search, closed: NONE });
  const closed = during.search === search ? during.closed : NONE;
  return {
    isOpen: (key) => (searching ? !closed.has(key) : opensAtFirst(key) !== browsing.has(key)),
    toggle: (key) => {
      if (searching) setDuring({ search, closed: toggled(closed, key) });
      else setBrowsing((was) => toggled(was, key));
    },
  };
}

export interface GroupedListProps {
  groups: readonly ListGroup[];
  /** Makes each group's heading a disclosure that opens and closes it (`useGroupDisclosure`). */
  disclosure?: GroupDisclosure | undefined;
  /**
   * The items are ruled rows from the `sm` breakpoint up, so there they touch: a row's hover fill
   * reaches the next rule.
   */
  ruled?: boolean | undefined;
  /**
   * In a panel, under its own h2: a rule above each group in place of space, and h3 headings as
   * wide as the group, their whole line opening it.
   */
  inPanel?: boolean | undefined;
}

/**
 * A list in named groups: each heading in the heading style, with a muted count of its matching
 * items beside it, not in it; more space between groups than within one; no surface or rule
 * between them. With a disclosure, each heading opens and closes its group behind a chevron.
 */
export function GroupedList({
  groups,
  disclosure,
  ruled = false,
  inPanel = false,
}: GroupedListProps) {
  const id = useId();
  return (
    <div className={`flex flex-col ${LOOK[inPanel ? "panel" : "page"].list}`}>
      {groups.map((group) => (
        <Group
          key={group.key}
          id={`${id}-${group.key}`}
          group={group}
          disclosure={disclosure}
          ruled={ruled}
          inPanel={inPanel}
        />
      ))}
    </div>
  );
}

/** The two looks: on the page, and in a panel under its own h2. */
const LOOK = {
  page: {
    list: "gap-6",
    group: "flex flex-col gap-1",
    heading: "px-1",
    button: "gap-1 pointer-fine:min-h-8",
    chevron: "size-4",
    count: "text-sm",
    items: "gap-1",
  },
  panel: {
    list: "",
    group: "border-border border-t py-1",
    heading: "px-2",
    button: "gap-2 after:absolute after:inset-0",
    chevron: "size-4.5",
    count: "",
    items: "",
  },
} as const;

function Group({
  id,
  group: { key, heading, count, countLabel, children },
  disclosure,
  ruled,
  inPanel,
}: {
  id: string;
  group: ListGroup;
  disclosure: GroupDisclosure | undefined;
  ruled: boolean;
  inPanel: boolean;
}) {
  const text = useText();
  const open = disclosure?.isOpen(key) ?? true;
  const look = LOOK[inPanel ? "panel" : "page"];
  const Heading = inPanel ? "h3" : "h2";
  return (
    <section aria-labelledby={`${id}-heading`} className={look.group}>
      <div className={`relative flex items-center justify-between gap-2 ${look.heading}`}>
        <Heading id={`${id}-heading`} className="min-w-0 text-base">
          {disclosure ? (
            // The heading's text is the group's name, not a label: no count goes in it.
            <button
              type="button"
              aria-expanded={open}
              aria-controls={`${id}-items`}
              aria-describedby={`${id}-count`}
              onClick={() => disclosure.toggle(key)}
              className={`flex min-h-11 items-center text-left ${look.button}`}
            >
              <ChevronRight
                aria-hidden
                className={`shrink-0 transition-transform ${look.chevron} ${open ? "rotate-90" : ""}`}
              />
              {heading}
            </button>
          ) : (
            heading
          )}
        </Heading>
        <span className={`text-text-muted tabular-nums ${look.count}`}>
          <span aria-hidden>
            {text({ key: "core.groupedList.count", values: { count } } satisfies CoreText)}
          </span>
          <span id={`${id}-count`} className="sr-only">
            {countLabel}
          </span>
        </span>
      </div>
      <ul
        id={`${id}-items`}
        hidden={!open}
        className={`flex flex-col ${look.items} ${ruled ? "sm:gap-0" : ""}`}
      >
        {children}
      </ul>
    </section>
  );
}
