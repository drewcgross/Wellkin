import { describe, expect, test } from "vitest";
import { scaleChoices } from "./scale-choice.ts";

describe("scaleChoices", () => {
  test("offers every value of a 0 to 10 scale, its 11 steps, as a row", () => {
    expect(scaleChoices({ min: 0, max: 10 })).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });

  test("offers a short scale's values from its low end", () => {
    expect(scaleChoices({ min: 1, max: 5 })).toEqual([1, 2, 3, 4, 5]);
    expect(scaleChoices({ min: -2, max: 2 })).toEqual([-2, -1, 0, 1, 2]);
  });

  test("leaves a scale of more than 11 steps to a number field", () => {
    expect(scaleChoices({ min: 0, max: 11 })).toBeNull();
    expect(scaleChoices({ min: 1, max: 100 })).toBeNull();
  });
});
