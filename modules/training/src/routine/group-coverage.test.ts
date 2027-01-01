import { describe, expect, test } from "vitest";
import { groupCoverage } from "./group-coverage.ts";
import type { RoutineMuscles } from "./routine-muscles.ts";

const routine = (
  name: string,
  muscles: Partial<RoutineMuscles> = {},
  state: { ready?: boolean; retiredAt?: string | null } = {},
) => ({
  name,
  ready: true,
  retiredAt: null,
  muscles: {
    stretches: false,
    primary: [],
    primarySets: [],
    secondary: [],
    unspecified: [],
    uncounted: [],
    ...muscles,
  },
  ...state,
});
const chest = (sets: number) => ({ primary: [{ id: "chest", sets }] });

describe("a group's primary muscle coverage", () => {
  test("adds up the working sets, those equal by name whatever the routines' order", () => {
    const push = routine("Push", {
      primary: [
        { id: "triceps", sets: 3 },
        { id: "chest", sets: 4 },
      ],
    });
    const pull = routine("Pull", { primary: [{ id: "biceps", sets: 3 }] });
    const expected = [
      { id: "chest", sets: 4 },
      { id: "biceps", sets: 3 },
      { id: "triceps", sets: 3 },
    ];
    expect(groupCoverage([push, pull]).primary).toEqual(expected);
    expect(groupCoverage([pull, push]).primary).toEqual(expected);
  });

  test("counts only the ready routines users can see, and names the rest in their order", () => {
    const coverage = groupCoverage([
      routine("Unfinished", chest(5), { ready: false }),
      routine("Push", chest(3)),
      routine("Old", chest(7), { retiredAt: "2026-12-01T08:00:00.000Z" }),
    ]);
    expect(coverage).toMatchObject({
      counted: 1,
      leftOut: ["Unfinished", "Old"],
      primary: [{ id: "chest", sets: 3 }],
    });
  });

  test("a muscle is secondary only when no routine works it as primary", () => {
    const coverage = groupCoverage([
      routine("Push", { ...chest(3), secondary: ["triceps", "shoulders"] }),
      routine("Arms", { primary: [{ id: "triceps", sets: 2 }], secondary: ["chest"] }),
    ]);
    expect(coverage.secondary).toEqual(["shoulders"]);
  });

  test("names each exercise it doesn't count, or whose muscles aren't known, once", () => {
    const coverage = groupCoverage([
      routine("Run", { unspecified: ["running"], uncounted: ["running"] }),
      routine("Mixed", { ...chest(3), unspecified: ["twist", "running"], uncounted: ["running"] }),
    ]);
    expect(coverage).toMatchObject({ unspecified: ["running", "twist"], uncounted: ["running"] });
  });

  test("a muscle only warmed up isn't counted, and is secondary only where a routine says so", () => {
    const warmUp = routine("Warm-up", {
      primary: [{ id: "calves", sets: 0 }],
      uncounted: ["calf-raise"],
    });
    expect(groupCoverage([routine("Push", chest(3)), warmUp])).toMatchObject({
      primary: [{ id: "chest", sets: 3 }],
      secondary: [],
      uncounted: ["calf-raise"],
    });
    expect(
      groupCoverage([routine("Push", { ...chest(3), secondary: ["calves"] }), warmUp]),
    ).toMatchObject({ primary: [{ id: "chest", sets: 3 }], secondary: ["calves"] });
  });

  test("stretching does no working sets, in a group of it alone too", () => {
    const stretch = routine("Mobility", {
      stretches: true,
      primary: [{ id: "hip-flexors", sets: 4 }],
      secondary: ["quadriceps"],
      uncounted: ["couch-stretch"],
    });
    expect(groupCoverage([stretch])).toMatchObject({
      primary: [],
      secondary: [],
      uncounted: ["couch-stretch"],
    });
    expect(groupCoverage([stretch, routine("Push", chest(3))]).primary).toEqual([
      { id: "chest", sets: 3 },
    ]);
  });
});
