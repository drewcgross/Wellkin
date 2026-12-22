import { describe, expect, test } from "vitest";
import { type AvailableEquipment, fitOf, fittingExercises } from "./equipment-fit.ts";

const bar = { id: "bar" };
const rings = { id: "rings" };
const dumbbells = { id: "dumbbells" };
const kettlebells = { id: "kettlebells" };
const bench = { id: "bench" };

const notSetUp: AvailableEquipment = { kind: "notSetUp" };
const none: AvailableEquipment = { kind: "none" };
const have = (...items: { id: string }[]): AvailableEquipment => ({ kind: "items", items });

const pullUp = { kind: "needs", needs: [[bar, rings]] } as const;
const benchPress = { kind: "needs", needs: [[dumbbells, kettlebells], [bench]] } as const;

describe("whether an exercise fits the user's equipment", () => {
  test("one needing no equipment is compatible with any list, an empty one included", () => {
    expect(fitOf({ kind: "none" }, none)).toBe("compatible");
    expect(fitOf({ kind: "none" }, have(bar))).toBe("compatible");
  });

  test("an explicitly empty list is incompatible with every listed need", () => {
    expect(fitOf(pullUp, none)).toBe("incompatible");
    expect(fitOf(benchPress, none)).toBe("incompatible");
  });

  test("any one alternative meets a need", () => {
    expect(fitOf(pullUp, have(rings))).toBe("compatible");
    expect(fitOf(pullUp, have(bar, rings))).toBe("compatible");
    expect(fitOf(pullUp, have(dumbbells))).toBe("incompatible");
  });

  test("every need must be met", () => {
    expect(fitOf(benchPress, have(kettlebells, bench))).toBe("compatible");
    expect(fitOf(benchPress, have(kettlebells))).toBe("incompatible");
    expect(fitOf(benchPress, have(bench))).toBe("incompatible");
  });

  test("there is not enough information when the requirement is unknown", () => {
    expect(fitOf({ kind: "unknown" }, have(bar))).toBe("notEnoughInformation");
    expect(fitOf({ kind: "unknown" }, none)).toBe("notEnoughInformation");
  });

  test("there is not enough information about any exercise while the list isn't set up", () => {
    expect(fitOf({ kind: "none" }, notSetUp)).toBe("notEnoughInformation");
    expect(fitOf(pullUp, notSetUp)).toBe("notEnoughInformation");
    expect(fitOf({ kind: "unknown" }, notSetUp)).toBe("notEnoughInformation");
  });
});

describe("the exercises that fit the user's equipment", () => {
  const exercises = [
    { id: "plank", equipmentRequirement: { kind: "none" } },
    { id: "pull-up", equipmentRequirement: pullUp },
    { id: "bench press", equipmentRequirement: benchPress },
    { id: "kata", equipmentRequirement: { kind: "unknown" } },
    { id: "jump", equipmentRequirement: { kind: "unknown" } },
  ] as const;

  test("keeps only the compatible ones, and counts those hidden for unknown equipment", () => {
    const { fitting, hiddenUnknown } = fittingExercises(exercises, have(bar));
    expect(fitting.map(({ id }) => id)).toEqual(["plank", "pull-up"]);
    expect(hiddenUnknown).toBe(2);
  });

  test("with no equipment, keeps those needing none", () => {
    expect(fittingExercises(exercises, none).fitting.map(({ id }) => id)).toEqual(["plank"]);
  });
});
