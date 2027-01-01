import { type RefObject, useLayoutEffect, useRef, useState } from "react";
import { shownFew } from "../../routine/group-facts.ts";
import { Explanation } from "../explanation.tsx";
import { RoutineThumbnail } from "../muscle-figure.tsx";
import { useTrainingText } from "../training-text.ts";
import { missingMuscles } from "./group-text.ts";
import type { RoutineSummary } from "./routines-query.ts";

/**
 * What the routines of a group work: the front and back of the body for each, as many as fit on
 * one line, and their names, ending with how many more there are. One button explains any
 * whose muscles aren't all known, as an unshaded figure would otherwise read as "works none".
 * Users see it on a group's card, or its row but for a phone's, and administrators on theirs.
 */
export function GroupFigures({
  routines,
  nameId,
}: {
  /** Those users see, in the group's order. */
  routines: readonly Pick<RoutineSummary, "id" | "name" | "muscles">[];
  /** The id of the group's name, which tells one group's button from another's. */
  nameId: string;
}) {
  const say = useTrainingText();
  const room = useRef<HTMLDivElement>(null);
  const { shown, more } = shownFew(routines, useMostFigures(room));
  const figures = useRef<HTMLDivElement>(null);
  const isShaded = useIsDisplayed(figures);
  const missing = missingMuscles(routines, { say, isShaded });
  const others =
    more > 0
      ? say({ key: "modules.training.routineGroups.more", values: { count: String(more) } })
      : null;
  const names = [
    ...shown.map(({ name }) => name),
    // Kept on one line.
    ...(others === null ? [] : [others.replaceAll(" ", "\u00a0")]),
  ].join(", ");
  return (
    <div ref={room} className="text-text-muted flex flex-col gap-2 text-sm">
      <div
        ref={figures}
        aria-hidden
        // Gone where its container has no room for two side by side.
        className="flex gap-3 @max-[140px]:hidden"
      >
        {shown.map(({ id, muscles }) => (
          <RoutineThumbnail key={id} size="group" muscles={muscles} />
        ))}
      </div>
      <div className="relative flex items-start pointer-fine:gap-2">
        <p className="min-w-0 break-words">{names}</p>
        {missing !== null && (
          // Level with the first line of the names.
          <span className="flex h-lh shrink-0 items-center">
            <Explanation
              label={{ key: "modules.training.routineGroups.muscleInformation" }}
              describedBy={nameId}
            >
              {missing}
            </Explanation>
          </span>
        )}
      </div>
    </div>
  );
}

/** In rem: a `group` thumbnail, and the gap between two. */
const FIGURE = 4;
const GAP = 0.75;

/** The most figures that fit on one line of `element`: the same for every group at a width. */
function useMostFigures(element: RefObject<HTMLElement | null>): number {
  const [most, setMost] = useState(1);
  useLayoutEffect(() => {
    const target = element.current;
    if (target === null) return undefined;
    const measure = () => {
      const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
      setMost(Math.max(1, Math.floor((target.clientWidth / rem + GAP) / (FIGURE + GAP))));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(target);
    return () => observer.disconnect();
  }, [element]);
  return most;
}

/** Whether `element` has a box on the page: a container query can take it away at any width. */
function useIsDisplayed(element: RefObject<HTMLElement | null>): boolean {
  const [isDisplayed, setIsDisplayed] = useState(true);
  useLayoutEffect(() => {
    const target = element.current;
    if (target === null) return undefined;
    const measure = () => setIsDisplayed(target.getClientRects().length > 0);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(target);
    return () => observer.disconnect();
  }, [element]);
  return isDisplayed;
}
