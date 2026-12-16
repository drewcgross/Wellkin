import { describe, expect, test } from "vitest";
import { instantAt, plainDateIn, plainTimeIn } from "../../index.ts";

/** UTC+13 in its summer, across the date line: its calendar day starts 13 hours before UTC's. */
const AUCKLAND = "Pacific/Auckland";

describe("instantAt", () => {
  test("reads a wall-clock date and time in the user's timezone", () => {
    expect(instantAt("2026-03-01", "07:15", AUCKLAND).toISOString()).toBe(
      "2026-02-28T18:15:00.000Z",
    );
  });

  test("puts a date with no time at 12:00 in the user's timezone", () => {
    expect(instantAt("2026-07-04", null, "America/New_York").toISOString()).toBe(
      "2026-07-04T16:00:00.000Z",
    );
  });

  test("a date-only reading lands at 12:00 on a day the clocks change", () => {
    // London springs forward at 01:00 UTC on 29 March 2026: noon is BST, UTC+1.
    expect(instantAt("2026-03-29", null, "Europe/London").toISOString()).toBe(
      "2026-03-29T11:00:00.000Z",
    );
  });

  test("throws on a date that is not YYYY-MM-DD", () => {
    expect(() => instantAt("1/3/2026", null, "UTC")).toThrow("Not a calendar date: 1/3/2026");
  });
});

describe("plainDateIn", () => {
  test("is the calendar date in the user's timezone, not UTC's", () => {
    expect(plainDateIn(new Date("2026-02-28T18:15:00Z"), AUCKLAND)).toBe("2026-03-01");
  });
});

describe("plainTimeIn", () => {
  test("is the 24-hour wall-clock time an instant shows in the timezone, to the minute", () => {
    expect(plainTimeIn(new Date("2026-02-28T18:15:59Z"), AUCKLAND)).toBe("07:15");
    expect(plainTimeIn(new Date("2026-03-01T00:05:00Z"), "UTC")).toBe("00:05");
  });

  test("round-trips through instantAt with plainDateIn", () => {
    const instant = new Date("2026-03-08T10:30:00Z");
    const zone = "America/New_York";

    expect(instantAt(plainDateIn(instant, zone), plainTimeIn(instant, zone), zone)).toEqual(
      instant,
    );
  });
});
