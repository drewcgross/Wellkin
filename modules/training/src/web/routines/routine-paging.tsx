import { ChevronLeft, ChevronRight } from "lucide-react";
import { Link, useNavigate } from "react-router";
import { useTrainingText } from "../training-text.ts";
import type { RoutineSummary } from "./routines-query.ts";
import type { RoutinesView, ViewLink } from "./routines-view.ts";

/** A routine's place in the results it was opened from. */
export interface PlaceInResults {
  /** Counting from 1. */
  position: number;
  count: number;
  previous: ViewLink | undefined;
  next: ViewLink | undefined;
  nextName: string | undefined;
}

/**
 * Where the routine `id` is in the results it was opened from, or undefined when it was opened
 * directly. Once `routines` have loaded, a result that has since gone is passed over.
 */
export function usePlaceInResults(
  id: string,
  { results: opened, linkTo }: Pick<RoutinesView, "results" | "linkTo">,
  routines: readonly RoutineSummary[],
): PlaceInResults | undefined {
  const nameOf = (other: string) => routines.find((routine) => routine.id === other)?.name;
  const results =
    routines.length === 0
      ? opened
      : opened.filter((result) => result === id || nameOf(result) !== undefined);
  const index = results.indexOf(id);
  if (index === -1) return undefined;
  const [previous, next] = [results[index - 1], results[index + 1]];
  return {
    position: index + 1,
    count: results.length,
    previous: previous === undefined ? undefined : linkTo(previous, results),
    next: next === undefined ? undefined : linkTo(next, results),
    nextName: next === undefined ? undefined : nameOf(next),
  };
}

const STEP =
  "text-text hover:bg-accent-surface active:bg-selected inline-flex size-11 shrink-0 items-center justify-center rounded-lg focus-visible:-outline-offset-4 aria-disabled:cursor-default aria-disabled:bg-transparent aria-disabled:opacity-35";

/** Previous and next through the results, with the routine's position in them. */
export function RoutinePaging({ place }: { place: PlaceInResults | undefined }) {
  const say = useTrainingText();
  const navigate = useNavigate();
  if (place === undefined) return null;
  // Stays focusable at either end, so the keyboard isn't sent back to the top of the page.
  const buttonTo = (link: ViewLink | undefined) => ({
    type: "button" as const,
    className: STEP,
    "aria-disabled": link === undefined,
    onClick: () => {
      if (link) void navigate(link.to, { state: link.state });
    },
  });
  return (
    <div className="text-text-muted flex items-center text-sm">
      <button
        {...buttonTo(place.previous)}
        aria-label={say({ key: "modules.training.routines.previous" })}
      >
        <ChevronLeft aria-hidden className="size-5" />
      </button>
      <span role="status" className="whitespace-nowrap">
        {say({
          key: "modules.training.routines.position",
          values: { position: String(place.position), count: String(place.count) },
        })}
      </span>
      <button {...buttonTo(place.next)} aria-label={say({ key: "modules.training.routines.next" })}>
        <ChevronRight aria-hidden className="size-5" />
      </button>
    </div>
  );
}

/** The next routine by name, after the steps where the page is one column. */
export function NextRoutine({ place }: { place: PlaceInResults | undefined }) {
  const say = useTrainingText();
  if (place?.next === undefined || place.nextName === undefined) return null;
  return (
    <div className="border-border bg-surface hover:bg-accent-surface/50 active:bg-selected relative flex min-h-14 items-center justify-between gap-3 rounded-2xl border px-4 py-2 xl:hidden">
      <div className="min-w-0">
        <span className="text-text-muted block text-sm">
          {say({ key: "modules.training.routines.upNext" })}
        </span>
        <Link
          {...place.next}
          className="text-text-strong focus-visible:after:outline-focus font-semibold break-words no-underline after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-2"
        >
          {place.nextName}
        </Link>
      </div>
      <ChevronRight aria-hidden className="size-5 shrink-0" />
    </div>
  );
}
