import { describe, expect, test } from "vitest";
import {
  formatDate,
  formatDateRange,
  formatTime,
  instantAt,
  plainDateIn,
  plainTimeIn,
} from "../../index.ts";

describe("instantAt", () => {
  test("reads a wall-clock date and time in the user's timezone", () => {
    expect(instantAt("2026-03-01", "07:15", "Pacific/Auckland").toISOString()).toBe(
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
    expect(plainDateIn(new Date("2026-02-28T18:15:00Z"), "Pacific/Auckland")).toBe("2026-03-01");
  });
});

describe("plainTimeIn", () => {
  test("is the 24-hour wall-clock time an instant shows in the timezone, to the minute", () => {
    expect(plainTimeIn(new Date("2026-02-28T18:15:59Z"), "Pacific/Auckland")).toBe("07:15");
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

describe("formatDate", () => {
  test("writes the date in the user's timezone", () => {
    expect(formatDate(new Date("2026-02-28T18:15:00Z"), "Pacific/Auckland")).toBe("Mar 1, 2026");
  });
});

describe("formatTime", () => {
  test("writes the time of day on the user's clock", () => {
    expect(formatTime(new Date("2026-02-28T18:15:00Z"), "Pacific/Auckland")).toBe("7:15 AM");
  });
});

describe("formatDateRange", () => {
  test("writes the dates in the user's timezone, the shared year once", () => {
    expect(
      formatDateRange(
        new Date("2026-01-31T18:15:00Z"),
        new Date("2026-02-28T18:15:00Z"),
        "Pacific/Auckland",
      ),
    ).toMatch(/^Feb 1\s–\sMar 1, 2026$/);
  });

  test("names both years when they differ, and one date when the range is a single day", () => {
    expect(
      formatDateRange(new Date("2025-12-30T12:00:00Z"), new Date("2026-01-02T12:00:00Z"), "UTC"),
    ).toMatch(/^Dec 30, 2025\s–\sJan 2, 2026$/);
    expect(
      formatDateRange(new Date("2026-03-01T08:00:00Z"), new Date("2026-03-01T20:00:00Z"), "UTC"),
    ).toBe("Mar 1, 2026");
  });
});
