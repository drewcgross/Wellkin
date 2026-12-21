import { describe, expect, test } from "vitest";
import { requirementText } from "./requirement-text.ts";

const item = (name: string) => ({ name });

describe("an equipment requirement in words", () => {
  test("names an unknown requirement and one needing nothing", () => {
    expect(requirementText({ kind: "unknown" })).toEqual({
      key: "modules.training.equipment.unknown",
    });
    expect(requirementText({ kind: "none" })).toEqual({ key: "modules.training.equipment.none" });
  });

  test("joins needs by and, and each need's alternatives by or", () => {
    expect(requirementText({ kind: "needs", needs: [[item("Pull-up bar")]] })).toBe("Pull-up bar");
    expect(
      requirementText({
        kind: "needs",
        needs: [[item("Dumbbells"), item("Kettlebells")], [item("Bench")]],
      }),
    ).toBe("Dumbbells or Kettlebells and Bench");
    expect(
      requirementText({
        kind: "needs",
        needs: [[item("Barbell")], [item("Squat rack")], [item("Plates")]],
      }),
    ).toBe("Barbell, Squat rack, and Plates");
  });
});
