import { describe, expect, test } from "vitest";
import { normalizeScale, scaleChanges, scaleViolations } from "./custom-scale.ts";

describe("a custom scale's rules", () => {
  test("bounds need max above min; labels up to 40 characters once trimmed", () => {
    expect(scaleViolations({ min: 0, max: 10, lowLabel: "None", highLabel: null })).toEqual([]);
    expect(scaleViolations({ min: 3, max: 3 })).toEqual([{ field: "max", rule: "not_above_min" }]);
    expect(scaleViolations({ min: 4, max: 1 })).toEqual([{ field: "max", rule: "not_above_min" }]);
    expect(
      scaleViolations({
        min: 0,
        max: 5,
        lowLabel: ` ${"a".repeat(40)} `,
        highLabel: "b".repeat(41),
      }),
    ).toEqual([{ field: "highLabel", rule: "too_long" }]);
  });

  test("blank or missing labels are stored as none", () => {
    expect(normalizeScale({ min: 1, max: 5, lowLabel: "  ", highLabel: " Worst " })).toEqual({
      min: 1,
      max: 5,
      lowLabel: null,
      highLabel: "Worst",
    });
    expect(normalizeScale({ min: 1, max: 5 })).toEqual({
      min: 1,
      max: 5,
      lowLabel: null,
      highLabel: null,
    });
  });

  test("tells a change of bounds (a new definition) from a change of labels only", () => {
    const current = { min: 0, max: 5, lowLabel: "None", highLabel: null };
    expect(scaleChanges(current, { ...current, max: 10 })).toBe("bounds");
    expect(scaleChanges(current, { ...current, highLabel: "Worst" })).toBe("labels");
    expect(scaleChanges(current, { ...current })).toBe("none");
  });
});
