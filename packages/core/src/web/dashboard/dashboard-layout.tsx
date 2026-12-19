import { type ReactNode, useId } from "react";
import type { TextDescriptor } from "../../text/translator.ts";
import { cn } from "../cn.ts";
import { useText } from "../text/text.tsx";

/**
 * A dashboard's page: its heading, then its sections, or its cards when they are the page (Home),
 * in one column, the most used first, at the width of two or three cards side by side, never
 * stretched across a wide screen.
 */
export function Dashboard({ children }: { children: ReactNode }) {
  return <div className="flex max-w-5xl flex-col gap-6">{children}</div>;
}

export interface DashboardSectionProps {
  /** Names the section's summaries ("Recent recordings"), an h2. */
  heading: TextDescriptor;
  /**
   * Beside the heading: the way into the section's full page ("View history >"), or a control over
   * what the section shows (which measurements its cards are for).
   */
  aside?: ReactNode;
  children: ReactNode;
}

/** A dashboard's section: its heading with its link or control beside it, then its summary. */
export function DashboardSection({ heading, aside, children }: DashboardSectionProps) {
  const text = useText();
  const id = useId();
  return (
    <section aria-labelledby={id} className="@container flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-x-4">
        <h2 id={id} className="text-text-strong text-2xl">
          {text(heading)}
        </h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

export interface DashboardCardsProps {
  /** Cards to a row where there is room: two for cards with a chart, three for short ones. */
  columns: 2 | 3;
  /** Each card a `li`, in the order they stack on a narrow screen. */
  children: ReactNode;
}

/**
 * Cards in columns where their width allows, stacked in the same order where it doesn't: a
 * section's, or a dashboard's own when its cards are the page (Home). Sized by its own width, not
 * the screen's, so the same cards fit beside a pane.
 */
export function DashboardCards({ columns, children }: DashboardCardsProps) {
  return (
    <div className="@container">
      <ul className={cn("grid gap-3", columns === 2 ? "@xl:grid-cols-2" : "@xl:grid-cols-3")}>
        {children}
      </ul>
    </div>
  );
}
