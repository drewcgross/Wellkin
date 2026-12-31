import type { Destination } from "./step-operations.ts";

/**
 * Where exercises added at a place went, for one editor: each goes after the last one added there.
 * A place is told apart by being the same object, not by the step it names: choosing the same step
 * again means right after it, not after what was added there since.
 *
 * Kept outside the editor's state, as it is read between two adds that can both land before React
 * renders the first.
 */
export function placeTrail() {
  const next = new WeakMap<Destination, Destination>();
  const before = new WeakMap<Destination, Destination>();
  const replaced = new WeakSet<Destination>();

  /** `place`, or after the last exercise added there since. */
  const latest = (place: Destination): Destination => {
    const followed = next.get(place);
    return followed === undefined ? place : latest(followed);
  };

  return {
    latest,
    /** The step `stepId` was added at `place`: gives where the next one goes. */
    follow: (place: Destination, stepId: string): Destination => {
      const after: Destination = { kind: "after", stepId };
      next.set(place, after);
      before.set(after, place);
      return after;
    },
    /** What was added to make `place` was taken back: gives the place it was added at, if any. */
    takeBack: (place: Destination): Destination | undefined => {
      const was = before.get(place);
      if (was !== undefined) next.delete(was);
      return was;
    },
    /** Whether this is the first exercise chosen to replace the one at `place`. */
    claim: (place: Destination): boolean => {
      if (replaced.has(place)) return false;
      replaced.add(place);
      return true;
    },
  };
}
