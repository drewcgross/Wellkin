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
  /** One line under the title: its fact and date ("80.0 kg · Dec 18"). */
  detail?: ReactNode;
  /** The row's summary, across from the title where there is room: a sparkline, a status. */
  children?: ReactNode;
}

/** One row of a dashboard card: its title and detail, its summary, then a chevron to its page. */
export function DashboardCardRow({ to, title, detail, children }: DashboardCardRowProps) {
  return (
    <li>
      <Link
        to={to}
        className="text-text hover:bg-selected/50 flex items-center gap-3 px-2 py-3 no-underline"
      >
        <span className="flex min-w-0 flex-1 flex-col gap-x-4 gap-y-1 @xs:flex-row @xs:items-center">
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="font-bold">{title}</span>
            {detail !== undefined && <span className="text-sm tabular-nums">{detail}</span>}
          </span>
          {children !== undefined && (
            <span className="flex flex-col text-sm tabular-nums @xs:items-end">{children}</span>
          )}
        </span>
        <ChevronRight aria-hidden className="text-text-muted size-4 shrink-0" />
      </Link>
    </li>
  );
}
