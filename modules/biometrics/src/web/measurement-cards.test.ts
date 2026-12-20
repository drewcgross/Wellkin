import { describe, expect, test } from "vitest";
import { measurementList } from "../../seed.ts";
import { cardPresentation, measurementCards } from "./measurement-cards.ts";

const measurementsWith = (withReadings: readonly string[]) =>
  measurementList({}, withReadings).items;
const ids = (measurements: readonly { id: string }[]) => measurements.map(({ id }) => id);
const cardIds = (
  measurements: Parameters<typeof measurementCards>[0],
  latestAt: Parameters<typeof measurementCards>[1],
) =>
  ids(measurementCards(measurements, latestAt, null).cards.map(({ measurement }) => measurement));

describe("measurementCards", () => {
  test("orders the measurements the user has recorded by their newest reading, newest first", () => {
    const measurements = measurementsWith(["weight", "waist", "energy"]);
    const latestAt = new Map([
      ["weight", "2026-02-26T08:00:00.000Z"],
      ["waist", "2026-02-28T08:00:00.000Z"],
      ["energy", "2026-02-27T08:00:00.000Z"],
    ]);

    expect(cardIds(measurements, latestAt)).toEqual(["waist", "energy", "weight"]);
  });

  test("compares instants, not their text: an offset can put the later reading first in text", () => {
    const measurements = measurementsWith(["weight", "waist"]);
    // 09:00 at +05:45 is 03:15 UTC, before waist's 04:00 UTC, though its text sorts after.
    const latestAt = new Map([
      ["weight", "2026-02-28T09:00:00.000+05:45"],
      ["waist", "2026-02-28T04:00:00.000Z"],
    ]);

    expect(cardIds(measurements, latestAt)).toEqual(["waist", "weight"]);
  });

  test("gives a measurement never recorded no card, even if a latest time is known for it", () => {
    const measurements = measurementsWith(["weight"]);
    const latestAt = new Map([
      ["weight", "2026-02-26T08:00:00.000Z"],
      ["waist", "2026-02-28T08:00:00.000Z"],
    ]);

    expect(cardIds(measurements, latestAt)).toEqual(["weight"]);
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

    expect(cardIds(measurements, latestAt)).toEqual(["weight", "height"]);
  });

  test("shows an available derived measurement by the time its value came to be", () => {
    const measurements = measurementsWith(["weight", "height"]);
    const latestAt = new Map([
      ["weight", "2026-02-26T08:00:00.000Z"],
      ["height", "2025-01-10T08:00:00.000Z"],
      ["bmi", "2026-02-26T08:00:00.000Z"],
    ]);

    // Ties keep the catalogue's order: weight comes before BMI there.
    expect(cardIds(measurements, latestAt)).toEqual(["weight", "bmi", "height"]);
  });

  test("caps the cards at the newest few", () => {
    const recorded = ["weight", "waist", "hips", "chest", "neck", "thigh", "calf", "energy"];
    const measurements = measurementsWith(recorded);
    // Each measurement a day older than the one before it, in the list's order.
    const latestAt = new Map(
      recorded.map((id, day) => [id, new Date(Date.UTC(2026, 1, 28 - day)).toISOString()]),
    );

    expect(cardIds(measurements, latestAt)).toEqual(recorded.slice(0, 6));
  });
});

/** Each card as its measurement's id and what it shows. */
const cardsOf = (...args: Parameters<typeof measurementCards>) =>
  measurementCards(...args).cards.map(({ measurement, state }) => [measurement.id, state]);

describe("measurementCards from a chosen tracking group", () => {
  const latestAt = new Map([
    ["weight", "2026-02-26T08:00:00.000Z"],
    ["waist", "2026-02-28T08:00:00.000Z"],
    ["energy", "2026-02-27T08:00:00.000Z"],
  ]);

  test("shows the group's measurements in the group's order, not by their newest reading", () => {
    const measurements = measurementsWith(["weight", "waist", "energy"]);

    expect(cardsOf(measurements, latestAt, ["energy", "weight"])).toEqual([
      ["energy", "value"],
      ["weight", "value"],
    ]);
  });

  test("shows a member never recorded as not recorded, never filling its place with another", () => {
    const measurements = measurementsWith(["weight"]);

    expect(cardsOf(measurements, latestAt, ["hips", "weight"])).toEqual([
      ["hips", "notRecorded"],
      ["weight", "value"],
    ]);
  });

  test("shows a derived member that can't be calculated as unavailable", () => {
    // BMI is listed with readings, as weight and height are, but its value is unavailable (null).
    const measurements = measurementsWith(["weight", "height"]);
    const unavailable = new Map<string, string | null>([...latestAt, ["bmi", null]]);

    expect(cardsOf(measurements, unavailable, ["bmi"])).toEqual([["bmi", "unavailable"]]);
  });

  test("shows a derived member whose inputs were never recorded as unavailable", () => {
    expect(cardsOf(measurementsWith([]), new Map(), ["bmi"])).toEqual([["bmi", "unavailable"]]);
  });

  test("leaves out a member whose latest could not be read, and one no longer in the catalogue", () => {
    // Waist's latest failed to load (absent); "gone" is no measurement the user can see.
    const measurements = measurementsWith(["weight", "waist"]);
    const loaded = new Map([...latestAt].filter(([id]) => id !== "waist"));

    expect(cardsOf(measurements, loaded, ["waist", "gone", "weight"])).toEqual([
      ["weight", "value"],
    ]);
  });

  test("keeps a member that could not be read in its place: no later member moves up into its slot", () => {
    const recorded = ["weight", "waist", "hips", "chest", "neck", "thigh", "calf"];
    const measurements = measurementsWith(recorded);
    // Waist's latest failed to load; calf, seventh, stays past the cap.
    const at = new Map(
      recorded.filter((id) => id !== "waist").map((id) => [id, "2026-02-26T08:00:00.000Z"]),
    );

    const { cards, total } = measurementCards(measurements, at, recorded);
    expect(ids(cards.map(({ measurement }) => measurement))).toEqual([
      "weight",
      "hips",
      "chest",
      "neck",
      "thigh",
    ]);
    expect(total).toBe(7);
  });

  test("caps a large group at its first few in the group's order, and says how many it holds", () => {
    const recorded = ["weight", "waist", "hips", "chest", "neck", "thigh", "calf", "energy"];
    const measurements = measurementsWith(recorded);
    const at = new Map(recorded.map((id) => [id, "2026-02-26T08:00:00.000Z"]));
    const group = recorded.toReversed();

    const { cards, total } = measurementCards(measurements, at, group);
    expect(ids(cards.map(({ measurement }) => measurement))).toEqual(group.slice(0, 6));
    expect(total).toBe(8);
  });

  test("shows only the newest when no group is chosen", () => {
    const measurements = measurementsWith(["weight", "waist", "energy"]);

    expect(cardsOf(measurements, latestAt, null)).toEqual([
      ["waist", "value"],
      ["energy", "value"],
      ["weight", "value"],
    ]);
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

describe("measurementCards with a smaller limit, as Home's card takes them", () => {
  const recorded = ["weight", "waist", "hips", "chest"];
  const measurements = measurementsWith(recorded);
  const at = new Map(recorded.map((id, index) => [id, `2026-02-2${String(index)}T08:00:00.000Z`]));

  test("takes the newest few from Recently recorded", () => {
    const { cards } = measurementCards(measurements, at, null, 3);
    expect(ids(cards.map(({ measurement }) => measurement))).toEqual(["chest", "hips", "waist"]);
  });

  test("takes a group's first few in its order, keeping one never recorded", () => {
    const withNew = measurementsWith(["weight", "waist"]);
    const { cards, total } = measurementCards(withNew, at, ["hips", "weight", "waist", "chest"], 3);
    expect(cards.map(({ measurement, state }) => [measurement.id, state])).toEqual([
      ["hips", "notRecorded"],
      ["weight", "value"],
      ["waist", "value"],
    ]);
    expect(total).toBe(4);
  });
});
