import { describe, expect, test } from "vitest";
import type { RoutineMuscles } from "../../routine/routine-muscles.ts";
import {
  byInvolvement,
  involvementIn,
  MuscleVerdict,
  muscleVerdict,
  setsFor,
  withPicked,
} from "./routine-muscle-filter.ts";

const muscles = (over: Partial<RoutineMuscles> = {}): RoutineMuscles => ({
  stretches: false,
  primary: [],
  primarySets: [],
  secondary: [],
  unspecified: [],
  uncounted: [],
  ...over,
});
const worksLats = (name: string, sets: number, over: Partial<RoutineMuscles> = {}) => ({
  name,
  muscles: muscles({
    primary: [{ id: "lats", sets }],
    primarySets: [{ ids: ["lats"], sets }],
    ...over,
  }),
});
const BENCH = muscles({
  primary: [
    { id: "chest", sets: 4 },
    { id: "triceps", sets: 4 },
  ],
  primarySets: [{ ids: ["chest", "triceps"], sets: 4 }],
  secondary: ["shoulders"],
});
const PARTLY = { ...BENCH, unspecified: ["an exercise"] };
const STRETCH = { ...BENCH, stretches: true };
const { Kept, Unknown, Hidden } = MuscleVerdict;

describe("finding routines by muscle", () => {
  test.each([
    ["Work keeps a primary muscle", BENCH, { work: ["chest"] }, Kept],
    ["Work keeps a secondary muscle", BENCH, { work: ["shoulders"] }, Kept],
    ["Work keeps any of several", BENCH, { work: ["calves", "chest"] }, Kept],
    ["Work hides a routine that works none", BENCH, { work: ["calves"] }, Hidden],
    ["Work can't tell when some aren't known", PARTLY, { work: ["calves"] }, Unknown],
    ["Work keeps a muscle known among some that aren't", PARTLY, { work: ["chest"] }, Kept],
    ["Work leaves mobility out", STRETCH, { work: ["chest"] }, Hidden],
    ["Work leaves out a routine with no exercises", muscles(), { work: ["chest"] }, Hidden],
    ["Avoid hides a primary muscle", BENCH, { avoid: ["chest"] }, Hidden],
    ["Avoid keeps a secondary muscle", BENCH, { avoid: ["shoulders"] }, Kept],
    ["Avoid can't tell when some aren't known", PARTLY, { avoid: ["calves"] }, Unknown],
    ["Avoid hides what is known to be primary", PARTLY, { avoid: ["chest"] }, Hidden],
    ["Avoid never hides mobility", STRETCH, { avoid: ["chest"] }, Kept],
    ["Avoid keeps a routine with no exercises", muscles(), { avoid: ["chest"] }, Kept],
    ["both must keep it", BENCH, { work: ["chest"], avoid: ["triceps"] }, Hidden],
    ["either can't tell", PARTLY, { work: ["chest"], avoid: ["calves"] }, Unknown],
    ["nothing chosen keeps everything", PARTLY, {}, Kept],
  ])("%s", (_name, routine, chosen, verdict) => {
    expect(muscleVerdict(routine, { work: [], avoid: [], ...chosen })).toBe(verdict);
  });

  test("a set that works several chosen muscles counts once", () => {
    const routine = muscles({
      primarySets: [
        { ids: ["chest", "triceps"], sets: 4 },
        { ids: ["triceps"], sets: 2 },
        { ids: ["calves"], sets: 5 },
      ],
    });
    expect(setsFor(routine, ["chest", "triceps"])).toBe(6);
    expect(setsFor(routine, ["chest"])).toBe(4);
  });

  test("results split by involvement, most primary sets first, then as they were", () => {
    const routines = [
      worksLats("A", 2),
      worksLats("B", 0, { primary: [], secondary: ["lats"] }),
      worksLats("C", 5),
      worksLats("D", 2),
    ];
    expect(
      byInvolvement(routines, ["lats"]).map(({ involvement, items }) => [
        involvement,
        items.map(({ name }) => name),
      ]),
    ).toEqual([
      ["primary", ["C", "A", "D"]],
      ["secondary", ["B"]],
    ]);
    expect(byInvolvement(routines.slice(0, 1), ["lats"])).toHaveLength(1);
  });

  test("which chosen muscles a routine has, primary or secondary", () => {
    expect(involvementIn(BENCH, ["shoulders", "chest", "calves"])).toEqual({
      primary: ["chest"],
      secondary: ["shoulders"],
    });
  });

  test("a muscle is chosen to work or to avoid, never both, head to foot", () => {
    const one = withPicked({ work: ["calves"], avoid: ["chest"] }, "work", "chest");
    expect(one).toEqual({ work: ["chest", "calves"], avoid: [] });
    expect(withPicked(one, "avoid", "calves")).toEqual({ work: ["chest"], avoid: ["calves"] });
    expect(withPicked(one, "work", "calves")).toEqual({ work: ["chest"], avoid: [] });
  });
});
