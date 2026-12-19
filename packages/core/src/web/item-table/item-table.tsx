import { ChevronRight } from "lucide-react";
import { createContext, type ReactNode, useContext } from "react";
import { Link, type To } from "react-router";
import type { TextDescriptor } from "../../text/translator.ts";
import { cn } from "../cn.ts";
import { useText } from "../text/text.tsx";

/** Where a column's cells go on a narrow table. */
export const NarrowPlace = {
  /** Kept on the row's first line, after the name: a short label such as a state. */
  Beside: "beside",
  /** Moved under the name: longer text, such as a description. */
  Under: "under",
} as const;
export type NarrowPlace = (typeof NarrowPlace)[keyof typeof NarrowPlace];

export interface ItemTableColumn {
  heading: TextDescriptor;
  /** As wide as its widest cell, so a label in it lines up from row to row. */
  fit?: boolean | undefined;
  /** Where the column's cells go on a narrow table; beside the name unless said. */
  narrow?: NarrowPlace | undefined;
}

export interface ItemTableProps {
  /** Names the table for assistive technology. */
  caption: TextDescriptor;
  /** Names the column of item names. */
  nameHeading: TextDescriptor;
  /** The columns after the name, in the order of each row's `cells`. */
  columns: readonly ItemTableColumn[];
  /** `ItemRow`s, one per item. */
  children: ReactNode;
}

const cell = "px-3 py-2.5 @max-lg:px-2";

/** The table's columns, for its rows to place their cells by. */
const ItemTableColumns = createContext<readonly ItemTableColumn[]>([]);

/**
 * A dense list of items of one kind, such as an administration list, as a table: each row the
 * item's name, which opens it from anywhere on the row, its facts in columns, then its ⋯ menu or
 * a chevron. The width is the table's own: where it is too narrow for the columns, each row
 * reflows, its short labels staying beside the name and longer text moving under it, so nothing
 * scrolls sideways or breaks mid-word.
 */
export function ItemTable({ caption, nameHeading, columns, children }: ItemTableProps) {
  const text = useText();
  const th = "text-text-muted text-start font-semibold";
  return (
    <div className="card @container px-3 @max-lg:px-1">
      <table className="w-full border-collapse">
        <caption className="sr-only">{text(caption)}</caption>
        <thead className="@max-lg:sr-only">
          <tr className="border-border border-b">
            <th scope="col" className={cn(cell, th)}>
              {text(nameHeading)}
            </th>
            {columns.map((column, index) => (
              <th
                key={index}
                scope="col"
                className={cn(cell, th, column.fit && "w-px whitespace-nowrap")}
              >
                {text(column.heading)}
              </th>
            ))}
            {/* Over the ⋯ menus or chevrons, which need no heading. */}
            <td className="w-px" />
          </tr>
        </thead>
        <ItemTableColumns value={columns}>
          <tbody>{children}</tbody>
        </ItemTableColumns>
      </table>
    </div>
  );
}

export interface ItemRowProps {
  /** The item's page, or its address with the item open. */
  to: To;
  /** History state for the item's page, such as the list's view to come back to. */
  state?: unknown;
  /** The item's name, which reads as the row's link. */
  name: ReactNode;
  /** Secondary lines under the name, such as its identifier. */
  details?: ReactNode;
  /** One per column after the name, in order. */
  cells: readonly ReactNode[];
  /** The item's ⋯ menu; without one, a chevron shows the row opens the item. */
  menu?: ReactNode;
  /**
   * Tints the row so items that stand out, such as those changed from their default, are found
   * at a glance. A cell says the same in words, as the tint alone says nothing to some users.
   */
  marked?: boolean | undefined;
}

/**
 * One item of an `ItemTable`: hovering tints the row, and the name's link covers it, so the whole
 * row opens the item while its ⋯ menu keeps its own behaviour.
 */
export function ItemRow({ to, state, name, details, cells, menu, marked }: ItemRowProps) {
  const columns = useContext(ItemTableColumns);
  const beside = columns.filter((column) => column.narrow !== NarrowPlace.Under).length;
  return (
    <tr
      // Only applied once the row is a grid, on a narrow table: name, beside cells, then the menu.
      style={{ gridTemplateColumns: `minmax(0,1fr) repeat(${beside + 1}, auto)` }}
      className={cn(
        "border-border hover:bg-selected/50 relative border-b last:border-b-0 @max-lg:grid @max-lg:items-center",
        marked && "bg-selected/30",
      )}
    >
      <th scope="row" className={cn(cell, "text-start font-normal @max-lg:row-start-1")}>
        <div className="flex flex-col items-start gap-0.5">
          <Link
            to={to}
            state={state}
            className="text-text-strong focus-visible:after:outline-focus font-bold no-underline outline-none after:absolute after:inset-0 hover:underline focus-visible:after:outline-2 focus-visible:after:-outline-offset-2"
          >
            {name}
          </Link>
          {details}
        </div>
      </th>
      {cells.map((content, index) => (
        <td
          key={index}
          className={cn(
            cell,
            columns[index]?.narrow === NarrowPlace.Under
              ? "@max-lg:col-span-full @max-lg:pt-0"
              : "@max-lg:row-start-1",
          )}
        >
          {content}
        </td>
      ))}
      {/* A menu's cell is positioned, so the menu paints above the name's link that covers the
          row; a chevron's isn't, so pressing it opens the item. */}
      <td className={cn("py-1 pe-1 text-end @max-lg:row-start-1 @lg:w-px", menu && "relative")}>
        {menu ?? <ChevronRight aria-hidden className="text-primary mx-2 size-5" />}
      </td>
    </tr>
  );
}
