import { expect, test } from "vitest";
import { MUSCLE_GROUPS } from "../vocabulary/muscle-groups.ts";
import { regionsOf } from "./anatomy-regions.ts";

test("every muscle group has a region on the front or the back", () => {
  const missing = MUSCLE_GROUPS.filter(
    (group) => regionsOf("front", group.id).length + regionsOf("back", group.id).length === 0,
  ).map((group) => group.id);
  expect(missing).toEqual([]);
});

// From #242's mapping: where each group is visible from that side.
test.each([
  [
    "front",
    [
      "neck",
      "traps",
      "shoulders",
      "chest",
      "biceps",
      "forearms",
      "abdominals",
      "obliques",
      "hip-flexors",
      "abductors",
      "adductors",
      "quadriceps",
    ],
  ],
  [
    "back",
    [
      "neck",
      "traps",
      "shoulders",
      "upper-back",
      "lats",
      "lower-back",
      "obliques",
      "triceps",
      "forearms",
      "abductors",
      "glutes",
      "adductors",
      "hamstrings",
      "calves",
    ],
  ],
] as const)("the %s shows the groups visible from that side", (side, shown) => {
  const drawn = MUSCLE_GROUPS.filter((group) => regionsOf(side, group.id).length > 0).map(
    (group) => group.id,
  );
  expect(drawn.toSorted()).toEqual([...shown].toSorted());
});

test("a group the figure doesn't know has no region", () => {
  expect(regionsOf("front", "wrists")).toEqual([]);
});
