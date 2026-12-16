import { describe, expect, test } from "vitest";
import {
  longHistoryReadings,
  type SeedReading,
  fixtureDefinitionId,
  seedReadingOutputs,
  sparseReadings,
} from "../../seed.ts";

const anchor = new Date("2026-03-01T09:30:00Z");
const context = { anchor, timeZone: "America/New_York", seed: 2 };

function seeded(overrides: Partial<SeedReading> = {}): SeedReading {
  return {
    id: "019ca000-0000-7000-8000-000000000001",
    measurement: "weight",
    entered: { value: 180, unit: "lb" },
    takenAt: new Date("2026-02-27T12:00:00Z"),
    note: null,
    loggedAt: new Date("2026-02-27T12:00:00Z"),
    edits: [],
    deletedAt: null,
    ...overrides,
  };
}

describe("seed builders", () => {
  test("tell the same story for the same context", () => {
    expect(sparseReadings(context)).toEqual(sparseReadings(context));
    expect(sparseReadings({ ...context, seed: 3 })).not.toEqual(sparseReadings(context));
  });

  test("give every reading a distinct UUIDv7", () => {
    const ids = longHistoryReadings({ ...context, seed: 3 }).map(({ id }) => id);

    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) {
      expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    }
  });
});

describe("seedReadingOutputs", () => {
  test("returns each reading's latest version in the canonical unit, deleted ones left out", () => {
    // A note is the recording's, so correcting it versions the recording, not the reading.
    const edited = seeded({
      edits: [{ at: new Date("2026-02-27T13:00:00Z"), note: "  Fixed  " }],
    });
    const deleted = seeded({
      id: "019ca000-0000-7000-8000-000000000002",
      deletedAt: new Date("2026-02-28T00:00:00Z"),
    });

    expect(seedReadingOutputs([edited, deleted], anchor)).toEqual([
      {
        id: edited.id,
        measurement: "weight",
        definition: fixtureDefinitionId("weight"),
        recording: { id: edited.id, version: 2 },
        value: { value: 81.6466266, unit: "kg" },
        takenAt: "2026-02-27T12:00:00.000Z",
        note: "Fixed",
        version: 1,
        createdAt: "2026-02-27T12:00:00.000Z",
        updatedAt: "2026-02-27T12:00:00.000Z",
      },
    ]);
  });

  test("refuses a reading that breaks the module's rules", () => {
    expect(() =>
      seedReadingOutputs([seeded({ entered: { value: 19, unit: "kg" } })], anchor),
    ).toThrow(/outside_limits/);
    expect(() =>
      seedReadingOutputs([seeded({ entered: { value: 80, unit: "cm" } })], anchor),
    ).toThrow(/not a unit of its measurement/);
  });

  test("refuses a change after the anchor", () => {
    const late = seeded({ deletedAt: new Date("2026-03-02T00:00:00Z") });

    expect(() => seedReadingOutputs([late], anchor)).toThrow(/after the anchor/);
  });
});
