import { describe, expect, test } from "vitest";
import { byActivity, searchExercises } from "./exercise-search.ts";

const exercise = (
  name: string,
  alternateNames: string[] = [],
  activity: string | null = "Strength",
) => ({
  id: name,
  name,
  alternateNames,
  activityCategory: activity === null ? null : { id: activity, name: activity, retired: false },
});

const LIBRARY = [
  exercise("Push-up", ["Press-up"]),
  exercise("Barbell back squat", ["Back squat"]),
  exercise("Crème squat"),
  exercise("Run", ["Jog"], "Cardio"),
  exercise("Deficit push-up", [], null),
];
const names = (search: string) => searchExercises(LIBRARY, search).map(({ name }) => name);

describe("searching exercises", () => {
  test("an empty search keeps every exercise, in order", () => {
    expect(names("  ")).toEqual(LIBRARY.map(({ name }) => name));
  });

  test("matches an alternate name", () => {
    expect(names("press")).toEqual(["Push-up"]);
    expect(names("jog")).toEqual(["Run"]);
  });

  test("needs every word, in any order, across the name and alternate names", () => {
    expect(names("squat back")).toEqual(["Barbell back squat"]);
    expect(names("push deficit")).toEqual(["Deficit push-up"]);
    expect(names("push squat")).toEqual([]);
  });

  test("ignores case and accents", () => {
    expect(names("CREME")).toEqual(["Crème squat"]);
    expect(names("pûsh-UP")).toEqual(["Push-up", "Deficit push-up"]);
  });
});

describe("grouping by activity", () => {
  test("keeps the list's order, with exercises stating no activity together", () => {
    expect(
      byActivity(LIBRARY).map(({ activity, items }) => [
        activity?.name ?? null,
        items.map(({ name }) => name),
      ]),
    ).toEqual([
      ["Strength", ["Push-up", "Barbell back squat", "Crème squat"]],
      ["Cardio", ["Run"]],
      [null, ["Deficit push-up"]],
    ]);
  });
});
