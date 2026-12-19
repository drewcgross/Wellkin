import { Link, type To } from "react-router";
import type { TextDescriptor } from "../../text/translator.ts";
import { useText } from "../text/text.tsx";

/** A page above the current one: where its link goes, and its name. */
export interface Crumb {
  to: To;
  /** The page's name, already rendered: it may be an item's name. */
  name: string;
}

export interface BreadcrumbProps {
  /** Names the trail for assistive technology. */
  label: TextDescriptor;
  /** The pages above this one, outermost first, each a link back to it. */
  trail: readonly [Crumb, ...Crumb[]];
  /** This page's name, already rendered: the end of the trail, not a link. */
  current: string;
}

const separator = (
  <span aria-hidden className="text-text-muted">
    /
  </span>
);

/**
 * Where a page sits in nested lists, above its heading: each page above it, outermost first, as a
 * link back, then the page itself. It is the page's visible way back on every screen, so it wraps
 * on a narrow one rather than hiding any step.
 */
export function Breadcrumb({ label, trail, current }: BreadcrumbProps) {
  const text = useText();
  return (
    <nav aria-label={text(label)}>
      <ol className="flex flex-wrap items-center gap-x-2 font-semibold">
        {trail.map((crumb, index) => (
          <li key={index} className="flex items-center gap-2">
            {index > 0 && separator}
            <Link
              to={crumb.to}
              className="text-primary inline-flex min-h-11 items-center hover:underline"
            >
              {crumb.name}
            </Link>
          </li>
        ))}
        <li aria-current="page" className="text-text-muted flex min-h-11 items-center gap-2">
          {separator}
          {current}
        </li>
      </ol>
    </nav>
  );
}
