import { describe, expect, test } from "vitest";
import { formatDate, formatTime, instantAt, plainDateIn } from "../../index.ts";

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
