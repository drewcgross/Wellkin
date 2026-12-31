import { describe, expect, test } from "vitest";
import { placeTrail } from "./place-trail.ts";
import type { Destination } from "./step-operations.ts";

const afterSquat = (): Destination => ({ kind: "after", stepId: "squat" });

describe("placeTrail", () => {
  test("each exercise added at a place follows the last one added there", () => {
    const trail = placeTrail();
    const chosen = afterSquat();
    expect(trail.latest(chosen)).toBe(chosen);
    trail.follow(trail.latest(chosen), "row");
    trail.follow(trail.latest(chosen), "plank");
    expect(trail.latest(chosen)).toEqual({ kind: "after", stepId: "plank" });
  });

  test("choosing the same step again means right after it", () => {
    const trail = placeTrail();
    trail.follow(afterSquat(), "row");
    expect(trail.latest(afterSquat())).toEqual({ kind: "after", stepId: "squat" });
  });

  test("taking an exercise back makes the place it was added at the place again", () => {
    const trail = placeTrail();
    const chosen = afterSquat();
    const afterRow = trail.follow(chosen, "row");
    expect(trail.takeBack(afterRow)).toBe(chosen);
    expect(trail.latest(chosen)).toBe(chosen);
    expect(trail.takeBack(chosen)).toBeUndefined();
  });

  test("only the first exercise chosen to replace one does", () => {
    const trail = placeTrail();
    const place: Destination = { kind: "replace", stepId: "squat" };
    expect(trail.claim(place)).toBe(true);
    expect(trail.claim(place)).toBe(false);
    expect(trail.claim({ ...place })).toBe(true);
  });

  test("one editor's places are not another's", () => {
    const place = afterSquat();
    placeTrail().follow(place, "row");
    expect(placeTrail().latest(place)).toBe(place);
  });
});
