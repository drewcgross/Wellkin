import { describe, expect, test } from "vitest";
import { rangeSummary } from "./range-summary.ts";

const kg = (value: number, takenAt: string) => ({
  takenAt,
  value: { value, unit: "kg" } as const,
});
const celsius = (value: number, takenAt: string) => ({
  takenAt,
  value: { value, unit: "celsius" } as const,
});
const pain = (value: number, takenAt: string) => ({
  takenAt,
  value: { value, unit: "scale:0-10" } as const,
});
const kilograms = { unit: "kg", step: 0.1 } as const;

describe("rangeSummary", () => {
  test("states the change from the range's first reading to its latest, in the unit shown", () => {
    const summary = rangeSummary(
      [
        kg(82.4, "2026-02-01T08:00:00Z"),
        kg(83.1, "2026-02-10T08:00:00Z"),
        kg(82.2, "2026-02-27T08:00:00Z"),
      ],
      kilograms,
      "UTC",
    );

    expect(summary?.change).toEqual({
      difference: -0.2,
      since: "2026-02-01T08:00:00Z",
    });
  });

  test("states the first, lowest and highest readings in the range, whatever order they come in", () => {
    const summary = rangeSummary(
      [
        kg(81.9, "2026-02-20T08:00:00Z"),
        kg(82.4, "2026-02-01T08:00:00Z"),
        kg(83.1, "2026-02-10T08:00:00Z"),
        kg(82.2, "2026-02-27T08:00:00Z"),
      ],
      kilograms,
      "UTC",
    );

    expect(summary?.first).toMatchObject({
      value: 82.4,
      takenAt: "2026-02-01T08:00:00Z",
    });
    expect(summary?.lowest).toMatchObject({
      value: 81.9,
      takenAt: "2026-02-20T08:00:00Z",
    });
    expect(summary?.highest).toMatchObject({
      value: 83.1,
      takenAt: "2026-02-10T08:00:00Z",
    });
    expect(summary?.latest).toMatchObject({
      value: 82.2,
      takenAt: "2026-02-27T08:00:00Z",
    });
  });

  test("counts the readings in the range, for the chart's caption", () => {
    const summary = rangeSummary(
      [
        kg(82.4, "2026-02-01T08:00:00Z"),
        kg(83.1, "2026-02-10T08:00:00Z"),
        kg(82.2, "2026-02-27T08:00:00Z"),
      ],
      kilograms,
      "UTC",
    );

    expect(summary?.count).toBe(3);
  });

  test("a tie for lowest or highest is the earliest, when the value was first seen", () => {
    const summary = rangeSummary(
      [
        kg(80, "2026-02-01T08:00:00Z"),
        kg(82, "2026-02-05T08:00:00Z"),
        kg(80, "2026-02-09T08:00:00Z"),
      ],
      kilograms,
      "UTC",
    );

    expect(summary?.lowest.takenAt).toBe("2026-02-01T08:00:00Z");
    expect(summary?.change?.difference).toBe(0);
  });

  test("a single reading is first, lowest, highest and latest, with no change to state", () => {
    const summary = rangeSummary([kg(82.4, "2026-02-01T08:00:00Z")], kilograms, "UTC");

    expect(summary?.first.value).toBe(82.4);
    expect(summary?.lowest.value).toBe(82.4);
    expect(summary?.highest.value).toBe(82.4);
    expect(summary?.latest.value).toBe(82.4);
    expect(summary?.change).toBeNull();
  });

  test("an empty range has nothing to summarise", () => {
    expect(rangeSummary([], kilograms, "UTC")).toBeNull();
  });

  test("the change is a difference in the user's unit: 1 °C warmer is 1.8 °F warmer", () => {
    const summary = rangeSummary(
      [celsius(36.5, "2026-02-01T08:00:00Z"), celsius(37.5, "2026-02-02T08:00:00Z")],
      { unit: "fahrenheit", step: 0.1 },
      "UTC",
    );

    expect(summary?.change?.difference).toBe(1.8);
  });

  test("the change is what the shown values differ by, never a rounding artefact", () => {
    // Shown as 82.4 kg and 82.4 kg: no change, not 0.04 kg rounded away to −0.
    const summary = rangeSummary(
      [kg(82.43, "2026-02-01T08:00:00Z"), kg(82.39, "2026-02-02T08:00:00Z")],
      kilograms,
      "UTC",
    );

    expect(Object.is(summary?.change?.difference, 0)).toBe(true);
  });

  test("a scale's change is in its own steps", () => {
    const summary = rangeSummary(
      [pain(3, "2026-02-01T08:00:00Z"), pain(5, "2026-02-02T08:00:00Z")],
      { unit: "scale:0-10", step: 1 },
      "UTC",
    );

    expect(summary?.change?.difference).toBe(2);
  });
});
