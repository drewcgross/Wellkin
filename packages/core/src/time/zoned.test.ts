import { describe, expect, test } from "vitest";
import {
  formatDate,
  formatDateRange,
  formatDateRangeAsOf,
  formatDateAsOf,
  formatTime,
  instantAt,
  plainDateIn,
  plainTimeIn,
} from "../../index.ts";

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

describe("formatDate", () => {
  test("writes the date in the user's timezone", () => {
    expect(formatDate(new Date("2026-02-28T18:15:00Z"), AUCKLAND)).toBe("Mar 1, 2026");
  });
});

describe("formatDateAsOf", () => {
  const now = new Date("2026-12-14T15:00:00Z");

  test("drops the year for a date in the current year", () => {
    expect(formatDateAsOf(new Date("2026-03-01T12:00:00Z"), "UTC", now)).toBe("Mar 1");
  });

  test("keeps the year for a date in an earlier year", () => {
    expect(formatDateAsOf(new Date("2025-12-14T12:00:00Z"), "UTC", now)).toBe("Dec 14, 2025");
  });

  test("judges the current year on the user's calendar, around New Year", () => {
    // 11:30 UTC on 31 Dec 2026 is already 00:30 on 1 Jan 2027 in Auckland (UTC+13).
    const newYearInAuckland = new Date("2026-12-31T11:30:00Z");
    const lastYearsEve = new Date("2026-12-31T09:00:00Z");

    expect(formatDateAsOf(lastYearsEve, AUCKLAND, newYearInAuckland)).toBe("Dec 31, 2026");
    expect(formatDateAsOf(lastYearsEve, "UTC", newYearInAuckland)).toBe("Dec 31");
  });
});

describe("formatDateRangeAsOf", () => {
  const now = new Date("2026-12-14T15:00:00Z");

  test("drops the year when both dates are in the current year", () => {
    expect(
      formatDateRangeAsOf(
        new Date("2026-02-01T12:00:00Z"),
        new Date("2026-03-01T12:00:00Z"),
        "UTC",
        now,
      ),
    ).toMatch(/^Feb 1\s–\sMar 1$/);
  });

  test("names the years when the range starts in an earlier year", () => {
    expect(
      formatDateRangeAsOf(
        new Date("2025-12-30T12:00:00Z"),
        new Date("2026-01-02T12:00:00Z"),
        "UTC",
        now,
      ),
    ).toMatch(/^Dec 30, 2025\s–\sJan 2, 2026$/);
  });
});

describe("formatTime", () => {
  test("writes the time of day on the user's clock", () => {
    expect(formatTime(new Date("2026-02-28T18:15:00Z"), AUCKLAND)).toBe("7:15 AM");
  });
});

describe("formatDateRange", () => {
  test("writes the dates in the user's timezone, the shared year once", () => {
    expect(
      formatDateRange(new Date("2026-01-31T18:15:00Z"), new Date("2026-02-28T18:15:00Z"), AUCKLAND),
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
