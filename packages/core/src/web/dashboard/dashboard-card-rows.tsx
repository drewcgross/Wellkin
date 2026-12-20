import { ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";

/**
 * A dashboard card's rows, each leading to its own item, a subtle line between them. Sized by the
 * card's width: in a narrow card each row's summary moves under its title.
 */
export function DashboardCardRows({ children }: { children: ReactNode }) {
  return <ul className="divide-border @container flex flex-col divide-y">{children}</ul>;
}

export interface DashboardCardRowProps {
  /** The item's page. */
  to: string;
  /** The item's name, the row's lead. */
  title: ReactNode;
  /**
   * The item's latest value, the row's most prominent text ("80.0 kg"), under its title, as a
   * measurement card's value on Overview leads it. The detail follows it on the same line.
   */
  value?: ReactNode;
  /** One line under the title: its fact and date ("At or below 82.0 kg · By Mar 31"), or the value's date. */
  detail?: ReactNode;
  /** The row's summary, across from the title where there is room: a sparkline, a status. */
  children?: ReactNode;
}

/**
 * One row of a dashboard card: its title, value and detail, its summary, then a chevron to its page,
 * as Overview's cards and the Goals list end in one. Hover tints it as Overview's cards do, never
 * as fully as a selection; muted text turns full strength on the tint, which leaves it short of 4.5:1.
 */
export function DashboardCardRow({ to, title, value, detail, children }: DashboardCardRowProps) {
  return (
    <li>
      <Link
        to={to}
        className="text-text hover:bg-selected/50 hover:[&_.text-text-muted]:text-text flex items-center gap-3 px-2 py-3 no-underline"
      >
        <span className="flex min-w-0 flex-1 flex-col gap-x-4 gap-y-1 @xs:flex-row @xs:items-center">
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="font-bold">{title}</span>
            {value === undefined ? (
              detail !== undefined && <span className="text-sm tabular-nums">{detail}</span>
            ) : (
              <span className="flex flex-wrap items-baseline gap-x-2 tabular-nums">
                <span className="text-xl font-bold">{value}</span>
                {detail !== undefined && <span className="text-text-muted text-sm">{detail}</span>}
              </span>
            )}
          </span>
          {children !== undefined && (
            <span className="flex flex-col text-sm tabular-nums empty:hidden @xs:items-end">
              {children}
            </span>
          )}
        </span>
        <ChevronRight aria-hidden className="text-primary size-5 shrink-0" />
      </Link>
    </li>
  );
}
