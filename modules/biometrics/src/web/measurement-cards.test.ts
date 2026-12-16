import { describe, expect, test } from "vitest";
import { measurementList } from "../../seed.ts";
import { cardPresentation, measurementCards } from "./measurement-cards.ts";

const measurementsWith = (withReadings: readonly string[]) =>
  measurementList({}, withReadings).items;
const ids = (measurements: readonly { id: string }[]) => measurements.map(({ id }) => id);

describe("measurementCards", () => {
  test("orders the measurements the user has recorded by their newest reading, newest first", () => {
    const measurements = measurementsWith(["weight", "waist", "energy"]);
    const latestAt = new Map([
      ["weight", "2026-02-26T08:00:00.000Z"],
      ["waist", "2026-02-28T08:00:00.000Z"],
      ["energy", "2026-02-27T08:00:00.000Z"],
    ]);

    expect(ids(measurementCards(measurements, latestAt))).toEqual(["waist", "energy", "weight"]);
  });

  test("compares instants, not their text: an offset can put the later reading first in text", () => {
    const measurements = measurementsWith(["weight", "waist"]);
    // 09:00 at +05:45 is 03:15 UTC, before waist's 04:00 UTC, though its text sorts after.
    const latestAt = new Map([
      ["weight", "2026-02-28T09:00:00.000+05:45"],
      ["waist", "2026-02-28T04:00:00.000Z"],
    ]);

    expect(ids(measurementCards(measurements, latestAt))).toEqual(["waist", "weight"]);
  });

  test("gives a measurement never recorded no card, even if a latest time is known for it", () => {
    const measurements = measurementsWith(["weight"]);
    const latestAt = new Map([
      ["weight", "2026-02-26T08:00:00.000Z"],
      ["waist", "2026-02-28T08:00:00.000Z"],
    ]);

    expect(ids(measurementCards(measurements, latestAt))).toEqual(["weight"]);
  });

  test("gives no card to a measurement whose latest is unknown or unavailable", () => {
    // Weight and height have readings, so BMI is listed with readings, but its value is
    // unavailable (null); waist's latest reading has not loaded or failed (absent).
    const measurements = measurementsWith(["weight", "height", "waist"]);
    const latestAt = new Map<string, string | null>([
      ["weight", "2026-02-26T08:00:00.000Z"],
      ["height", "2025-01-10T08:00:00.000Z"],
      ["bmi", null],
    ]);

    expect(ids(measurementCards(measurements, latestAt))).toEqual(["weight", "height"]);
  });

  test("shows an available derived measurement by the time its value came to be", () => {
    const measurements = measurementsWith(["weight", "height"]);
    const latestAt = new Map([
      ["weight", "2026-02-26T08:00:00.000Z"],
      ["height", "2025-01-10T08:00:00.000Z"],
      ["bmi", "2026-02-26T08:00:00.000Z"],
    ]);

    // Ties keep the catalogue's order: weight comes before BMI there.
    expect(ids(measurementCards(measurements, latestAt))).toEqual(["weight", "bmi", "height"]);
  });

  test("caps the cards at the newest few", () => {
    const recorded = ["weight", "waist", "hips", "chest", "neck", "thigh", "calf", "energy"];
    const measurements = measurementsWith(recorded);
    // Each measurement a day older than the one before it, in the list's order.
    const latestAt = new Map(
      recorded.map((id, day) => [id, new Date(Date.UTC(2026, 1, 28 - day)).toISOString()]),
    );

    expect(ids(measurementCards(measurements, latestAt))).toEqual(recorded.slice(0, 6));
  });
});

describe("cardPresentation", () => {
  const measurements = measurementsWith(["weight", "height", "energy"]);
  const measurement = (id: string) => {
    const found = measurements.find((entry) => entry.id === id);
    if (!found) throw new Error(`No measurement ${id}`);
    return found;
  };

  test("draws a quantity's trend once it has enough readings in the window", () => {
    expect(cardPresentation(measurement("weight"), 3)).toBe("trend");
  });

  test("shows a quantity with too few readings for a trend as its latest value only", () => {
    expect(cardPresentation(measurement("weight"), 2)).toBe("latest");
    expect(cardPresentation(measurement("weight"), 0)).toBe("latest");
  });

  test("shows a scale on its bounded bar, however many readings it has", () => {
    expect(cardPresentation(measurement("energy"), 0)).toBe("scale");
    expect(cardPresentation(measurement("energy"), 30)).toBe("scale");
  });

  test("shows a derived measurement with its inputs", () => {
    expect(cardPresentation(measurement("bmi"), 30)).toBe("derived");
  });
});
