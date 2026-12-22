import { describe, expect, test } from "vitest";
import { formatClockDuration, parseClockDuration } from "../../index.ts";

describe("formatClockDuration", () => {
  test.each([
    [0, "0:00"],
    [5_000, "0:05"],
    [90_000, "1:30"],
    [3_599_000, "59:59"],
    [3_600_000, "1:00:00"],
    [3_725_000, "1:02:05"],
    [36_000_000, "10:00:00"],
  ])("writes %d ms as %s", (ms, text) => {
    expect(formatClockDuration(ms)).toBe(text);
  });

  test("rounds to the nearest second, across the hour", () => {
    expect(formatClockDuration(1_499)).toBe("0:01");
    expect(formatClockDuration(1_500)).toBe("0:02");
    expect(formatClockDuration(3_599_600)).toBe("1:00:00");
  });

  test.each([-1_000, Number.NaN, Number.POSITIVE_INFINITY])("refuses %d ms", (ms) => {
    expect(() => formatClockDuration(ms)).toThrow(RangeError);
  });
});

describe("parseClockDuration", () => {
  test.each([
    ["0:05", 5_000],
    ["1:30", 90_000],
    ["59:59", 3_599_000],
    ["1:00:00", 3_600_000],
    ["1:02:05", 3_725_000],
    ["90:00", 5_400_000],
    [" 2:00 ", 120_000],
  ])("reads %j as %d ms", (text, ms) => {
    expect(parseClockDuration(text)).toBe(ms);
  });

  test("reads back what it writes", () => {
    for (const ms of [0, 59_000, 3_599_000, 3_600_000, 86_399_000]) {
      expect(parseClockDuration(formatClockDuration(ms))).toBe(ms);
    }
  });

  test.each([
    "",
    "5",
    "1:5",
    "1:60",
    "1:60:00",
    "1:00:60",
    "1:2:03",
    "-1:00",
    "-0:30",
    "1:-30",
    "1.5:00",
    "1:00:00:00",
    "a:bc",
    ":30",
  ])("refuses %j", (text) => {
    expect(parseClockDuration(text)).toBeUndefined();
  });
});
