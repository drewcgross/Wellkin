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

/**
 * Ends each page above this one: a space's width, "/", then 8px. The space is a margin, not a
 * character, so a line never breaks between a name and its "/", and a break opportunity after it,
 * so a wrapped line starts with the next name, never with "/".
 */
const separator = (
  <>
    <span aria-hidden className="text-text-muted mr-2 ml-1">
      /
    </span>
    <wbr />
  </>
);

/**
 * Where a page sits in nested lists, above its heading: each page above it, outermost first, as a
 * link back, then the page itself. It is the page's visible way back on every screen, so it wraps
 * on a narrow one rather than hiding any step: as running text, so a long name wraps within its
 * line, while this page's name never breaks: it moves to a line of its own, and wraps there only if
 * it is longer than a whole line.
 */
export function Breadcrumb({ label, trail, current }: BreadcrumbProps) {
  const text = useText();
  return (
    <nav aria-label={text(label)}>
      {/* Inline, so it wraps as running text does. Each link's padding makes every line of it a
          44px touch area; where lines meet, its name is above the padding of the lines beside it,
          so a tap on a name always goes to that name's page. */}
      <ol className="isolate py-3 leading-6 font-semibold">
        {trail.map((crumb, index) => (
          <li key={index} className="inline">
            <Link to={crumb.to} className="text-primary py-3 hover:underline">
              <span className="relative z-1 py-0.5">{crumb.name}</span>
            </Link>
            {separator}
          </li>
        ))}
        {/* A box the line never breaks inside, its name in a block: a list item, not running text
            the links sit in, so the links pass axe's link-in-text-block however short their
            names. Too long for a line, it takes its own and wraps within it. */}
        <li
          aria-current="page"
          className="text-text-muted relative z-1 inline-block max-w-full align-top"
        >
          <span className="block">{current}</span>
        </li>
      </ol>
    </nav>
  );
}
