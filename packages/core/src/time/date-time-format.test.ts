import { describe, expect, test } from "vitest";
import {
  DateFormat,
  formatDate,
  formatDateAsOf,
  formatDateRange,
  formatDateRangeAsOf,
  formatShortDate,
  formatTime,
  TimeFormat,
} from "../../index.ts";

/** UTC+13 in its summer, across the date line: its calendar day starts 13 hours before UTC's. */
const AUCKLAND = "Pacific/Auckland";

const monthFirst = { timeZone: "UTC", dateFormat: DateFormat.MonthFirst } as const;
const dayFirst = { timeZone: "UTC", dateFormat: DateFormat.DayFirst } as const;
const iso = { timeZone: "UTC", dateFormat: DateFormat.Iso } as const;

const dec14 = new Date("2026-12-14T12:00:00Z");
const dec14LastYear = new Date("2025-12-14T12:00:00Z");
const now = new Date("2026-12-16T15:00:00Z");

describe("formatDate", () => {
  test("writes the date on the user's calendar, not UTC's", () => {
    expect(
      formatDate(new Date("2026-02-28T18:15:00Z"), { ...monthFirst, timeZone: AUCKLAND }),
    ).toBe("Mar 1, 2026");
  });

  test.each([
    ["month first", monthFirst, "Dec 14, 2026"],
    ["day first", dayFirst, "14 Dec 2026"],
    ["ISO", iso, "2026-12-14"],
  ])("writes %s with the year", (_, prefs, expected) => {
    expect(formatDate(dec14, prefs)).toBe(expected);
  });

  test("writes September's short name the same way in every format", () => {
    const sep3 = new Date("2026-09-03T12:00:00Z");
    expect(formatDate(sep3, monthFirst)).toBe("Sep 3, 2026");
    expect(formatDate(sep3, dayFirst)).toBe("3 Sep 2026");
  });
});

describe("formatDateAsOf", () => {
  test.each([
    ["month first", monthFirst, "Dec 14", "Dec 14, 2025"],
    ["day first", dayFirst, "14 Dec", "14 Dec 2025"],
    ["ISO, which always shows the year,", iso, "2026-12-14", "2025-12-14"],
  ])("writes %s without the year only in the current year", (_, prefs, thisYear, lastYear) => {
    expect(formatDateAsOf(dec14, prefs, now)).toBe(thisYear);
    expect(formatDateAsOf(dec14LastYear, prefs, now)).toBe(lastYear);
  });

  test("judges the current year in the user's timezone", () => {
    // Already 2027 in Auckland, still 2026 in UTC.
    const newYearInAuckland = new Date("2026-12-31T12:00:00Z");
    const lastYearsEve = new Date("2026-12-31T00:00:00Z");

    expect(
      formatDateAsOf(lastYearsEve, { ...monthFirst, timeZone: AUCKLAND }, newYearInAuckland),
    ).toBe("Dec 31, 2026");
    expect(formatDateAsOf(lastYearsEve, monthFirst, newYearInAuckland)).toBe("Dec 31");
  });
});

describe("formatShortDate", () => {
  test.each([
    ["month first", monthFirst, "Dec 14", "Dec 14"],
    ["day first", dayFirst, "14 Dec", "14 Dec"],
    ["ISO, with the year", iso, "2026-12-14", "2025-12-14"],
  ])("writes %s for a chart axis, whatever the year", (_, prefs, thisYear, lastYear) => {
    expect(formatShortDate(dec14, prefs)).toBe(thisYear);
    expect(formatShortDate(dec14LastYear, prefs)).toBe(lastYear);
  });
});

describe("formatDateRange", () => {
  const feb1 = new Date("2026-02-01T12:00:00Z");
  const mar1 = new Date("2026-03-01T12:00:00Z");
  const dec30 = new Date("2025-12-30T12:00:00Z");
  const jan2 = new Date("2026-01-02T12:00:00Z");

  test("writes the dates in the user's timezone", () => {
    expect(
      formatDateRange(new Date("2026-01-31T18:15:00Z"), new Date("2026-02-28T18:15:00Z"), {
        ...monthFirst,
        timeZone: AUCKLAND,
      }),
    ).toMatch(/^Feb 1\s–\sMar 1, 2026$/);
  });

  test.each([
    ["month first", monthFirst, /^Feb 1\s–\sMar 1, 2026$/, /^Dec 30, 2025\s–\sJan 2, 2026$/],
    ["day first", dayFirst, /^1 Feb\s–\s1 Mar 2026$/, /^30 Dec 2025\s–\s2 Jan 2026$/],
    ["ISO", iso, /^2026-02-01\s–\s2026-03-01$/, /^2025-12-30\s–\s2026-01-02$/],
  ])("writes %s, a shared year once", (_, prefs, sameYear, acrossYears) => {
    expect(formatDateRange(feb1, mar1, prefs)).toMatch(sameYear);
    expect(formatDateRange(dec30, jan2, prefs)).toMatch(acrossYears);
  });

  test.each([
    ["month first", monthFirst, "Mar 1, 2026"],
    ["day first", dayFirst, "1 Mar 2026"],
    ["ISO", iso, "2026-03-01"],
  ])("writes a span within one day as that day, %s", (_, prefs, expected) => {
    expect(
      formatDateRange(new Date("2026-03-01T08:00:00Z"), new Date("2026-03-01T20:00:00Z"), prefs),
    ).toBe(expected);
  });
});

describe("formatDateRangeAsOf", () => {
  const feb1 = new Date("2026-02-01T12:00:00Z");
  const mar1 = new Date("2026-03-01T12:00:00Z");

  test.each([
    ["month first", monthFirst, /^Feb 1\s–\sMar 1$/],
    ["day first", dayFirst, /^1 Feb\s–\s1 Mar$/],
    ["ISO, with the years", iso, /^2026-02-01\s–\s2026-03-01$/],
  ])("drops the year when both dates are in the current year, %s", (_, prefs, expected) => {
    expect(formatDateRangeAsOf(feb1, mar1, prefs, now)).toMatch(expected);
  });

  test("names the years when the range starts in an earlier year", () => {
    expect(
      formatDateRangeAsOf(
        new Date("2025-12-30T12:00:00Z"),
        new Date("2026-01-02T12:00:00Z"),
        dayFirst,
        now,
      ),
    ).toMatch(/^30 Dec 2025\s–\s2 Jan 2026$/);
  });
});

describe("formatTime", () => {
  const morning = new Date("2026-02-28T18:15:00Z");
  const evening = new Date("2026-03-01T06:05:00Z");

  test.each([
    ["12-hour", TimeFormat.TwelveHour, "7:15 AM", "7:05 PM"],
    ["24-hour", TimeFormat.TwentyFourHour, "07:15", "19:05"],
  ])("writes the time of day on the user's clock, %s", (_, timeFormat, am, pm) => {
    expect(formatTime(morning, { timeZone: AUCKLAND, timeFormat })).toBe(am);
    expect(formatTime(evening, { timeZone: AUCKLAND, timeFormat })).toBe(pm);
  });

  test("writes midnight as 12 AM on a 12-hour clock and 00 on a 24-hour one", () => {
    const midnight = new Date("2026-03-01T00:00:00Z");
    expect(formatTime(midnight, { timeZone: "UTC", timeFormat: TimeFormat.TwelveHour })).toBe(
      "12:00 AM",
    );
    expect(formatTime(midnight, { timeZone: "UTC", timeFormat: TimeFormat.TwentyFourHour })).toBe(
      "00:00",
    );
  });
});
