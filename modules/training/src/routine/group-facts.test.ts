import { describe, expect, test } from "vitest";
import {
  groupMuscles,
  groupTime,
  MuscleInformation,
  musclesKnown,
  shownFew,
} from "./group-facts.ts";
import type { RoutineMuscles } from "./routine-muscles.ts";

const MINUTE = 60_000;
const about = (low: number, high = low) => ({
  low: { value: low * MINUTE, unit: "ms" as const },
  high: { value: high * MINUTE, unit: "ms" as const },
  estimated: true,
});
const muscles = (facts: Partial<RoutineMuscles>): RoutineMuscles => ({
  stretches: false,
  primary: [],
  primarySets: [],
  secondary: [],
  unspecified: [],
  uncounted: [],
  ...facts,
});

describe("how many of a group's routines are shown", () => {
  test.each([
    { of: 3, most: 4, shown: 3, more: 0 },
    { of: 4, most: 4, shown: 4, more: 0 },
    { of: 5, most: 4, shown: 4, more: 1 },
    { of: 6, most: 4, shown: 4, more: 2 },
    { of: 12, most: 4, shown: 4, more: 8 },
    { of: 3, most: 2, shown: 2, more: 1 },
    { of: 4, most: 2, shown: 2, more: 2 },
  ])("$shown of $of with room for $most, and $more more", ({ of, most, shown, more }) => {
    const few = shownFew(
      Array.from({ length: of }, (_, index) => index),
      most,
    );
    expect([few.shown.length, few.more]).toEqual([shown, more]);
  });
});

describe("how long each routine takes", () => {
  test("one time when they are close, a range when they aren't", () => {
    expect(groupTime([about(29), about(31)])).toEqual(about(30));
    expect(groupTime([about(48), about(39)])).toEqual(about(40, 50));
  });

  test("set times stay exact", () => {
    const set = { ...about(20), estimated: false };
    expect(groupTime([set, { ...about(22), estimated: false }])).toEqual({
      ...about(20, 22),
      estimated: false,
    });
  });

  test("none when any routine has none", () => {
    expect(groupTime([about(30), null])).toBeNull();
  });
});

describe("a group's muscles", () => {
  test("adds up the working sets, most first and then by name", () => {
    const total = groupMuscles([
      muscles({
        primary: [
          { id: "chest", sets: 3 },
          { id: "glutes", sets: 6 },
        ],
        secondary: ["triceps", "shoulders"],
      }),
      muscles({
        primary: [
          { id: "shoulders", sets: 3 },
          { id: "glutes", sets: 3 },
          { id: "abdominals", sets: 3 },
          { id: "calves", sets: 0 },
        ],
      }),
    ]);

    expect(total).toEqual({
      stretches: false,
      primary: [
        { id: "glutes", sets: 9 },
        { id: "abdominals", sets: 3 },
        { id: "chest", sets: 3 },
        { id: "shoulders", sets: 3 },
        { id: "calves", sets: 0 },
      ],
      secondary: ["triceps"],
    });
  });

  test("keeps a muscle that is only warmed up, never as secondary", () => {
    const warmUp = muscles({ primary: [{ id: "calves", sets: 0 }] });
    const other = muscles({ secondary: ["calves", "glutes"] });

    expect(groupMuscles([warmUp, other])).toMatchObject({
      primary: [{ id: "calves", sets: 0 }],
      secondary: ["glutes"],
    });
  });

  test("a routine that only stretches adds none, unless every one does", () => {
    const stretch = muscles({ stretches: true, primary: [{ id: "glutes", sets: 2 }] });
    const work = muscles({ primary: [{ id: "chest", sets: 3 }] });

    expect(groupMuscles([stretch, work]).primary).toEqual([{ id: "chest", sets: 3 }]);
    expect(groupMuscles([stretch, stretch])).toMatchObject({
      stretches: true,
      primary: [{ id: "glutes", sets: 4 }],
    });
  });

  test.each([
    {
      name: "all known",
      facts: { primary: [{ id: "chest", sets: 1 }] },
      known: MuscleInformation.All,
    },
    {
      name: "some known",
      facts: { primary: [{ id: "chest", sets: 1 }], unspecified: ["x"] },
      known: MuscleInformation.Some,
    },
    { name: "none known", facts: { unspecified: ["x"] }, known: MuscleInformation.None },
  ])("$name", ({ facts, known }) => {
    expect(musclesKnown(muscles(facts))).toBe(known);
  });
});
