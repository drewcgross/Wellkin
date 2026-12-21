import { describe, expect, test } from "vitest";
import { variationMuscles } from "./variation-muscles.ts";

const works = (primary: string[], secondary: string[] = []) => ({
  muscleGroups: { primary, secondary },
});

describe("a variation's muscles beside the open exercise's", () => {
  test("says nothing when both mainly work the same groups, in any order", () => {
    expect(
      variationMuscles(works(["chest", "triceps"], ["shoulders"]), works(["triceps", "chest"])),
    ).toBeNull();
  });

  test("names the variation's primary groups, head to foot, when they differ", () => {
    expect(variationMuscles(works(["chest", "triceps"]), works(["triceps", "shoulders"]))).toEqual({
      key: "modules.training.variations.mainly",
      values: { muscles: "shoulders and triceps" },
    });
    expect(variationMuscles(works(["chest"]), works(["chest", "upper-back"]))).toEqual({
      key: "modules.training.variations.mainly",
      values: { muscles: "chest and upper back" },
    });
  });

  test("says the muscles are not specified when either exercise's are unknown", () => {
    const unspecified = { key: "modules.training.variations.musclesUnspecified" };
    expect(variationMuscles(works(["chest"]), works([]))).toEqual(unspecified);
    expect(variationMuscles(works([]), works(["chest"]))).toEqual(unspecified);
    expect(variationMuscles(works([]), works([]))).toEqual(unspecified);
  });

  test("treats an exercise naming only secondary groups as not saying what it mainly works", () => {
    expect(variationMuscles(works(["chest"]), works([], ["triceps"]))).toEqual({
      key: "modules.training.variations.musclesUnspecified",
    });
  });
});
