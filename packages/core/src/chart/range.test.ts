import { describe, expect, test } from "vitest";
import {
  ChartRange,
  DEFAULT_CHART_RANGE,
  rangeWindow,
  showsTrend,
  sparklineWindow,
} from "../../index.ts";

const now = new Date("2026-03-01T09:30:00Z");

describe("rangeWindow", () => {
  test("defaults to 3M", () => {
    expect(DEFAULT_CHART_RANGE).toBe("3M");
  });

  test("ends now", () => {
    expect(rangeWindow(ChartRange.Month, now, "UTC").to.toISOString()).toBe(
      "2026-03-01T09:30:00.000Z",
    );
  });

  test.each([
    [ChartRange.Month, "2026-02-01T00:00:00.000Z"],
    [ChartRange.ThreeMonths, "2025-12-01T00:00:00.000Z"],
    [ChartRange.Year, "2025-03-01T00:00:00.000Z"],
  ])("%s starts at the start of the day that many months ago", (range, from) => {
    expect(rangeWindow(range, now, "UTC").from?.toISOString()).toBe(from);
  });

  test("starts at the start of the day in the user's timezone, not UTC's", () => {
    // 09:30 UTC on 1 March is 22:30 on 1 March in Auckland (UTC+13): the window starts at
    // Auckland's midnight on 1 February, 11:00 UTC on 31 January.
    expect(rangeWindow(ChartRange.Month, now, "Pacific/Auckland").from?.toISOString()).toBe(
      "2026-01-31T11:00:00.000Z",
    );
  });

  test("uses the user's calendar date, which may differ from UTC's", () => {
    // 20:00 UTC on 31 March is 05:00 on 1 April in Tokyo.
    const evening = new Date("2026-03-31T20:00:00Z");
    expect(rangeWindow(ChartRange.Month, evening, "Asia/Tokyo").from?.toISOString()).toBe(
      "2026-02-28T15:00:00.000Z",
    );
  });

  test("a month back from the 31st clamps to the end of a shorter month", () => {
    const endOfMarch = new Date("2026-03-31T12:00:00Z");
    expect(rangeWindow(ChartRange.Month, endOfMarch, "UTC").from?.toISOString()).toBe(
      "2026-02-28T00:00:00.000Z",
    );
  });

  test("a start of day across a DST change keeps that day's offset", () => {
    // New York is on EST (UTC-5) on 1 March and EDT (UTC-4) on 1 April.
    const april = new Date("2026-04-01T16:00:00Z");
    expect(rangeWindow(ChartRange.Month, april, "America/New_York").from?.toISOString()).toBe(
      "2026-03-01T05:00:00.000Z",
    );
  });

  test("All has no start: it starts at the first reading", () => {
    expect(rangeWindow(ChartRange.All, now, "UTC").from).toBeNull();
  });
});

describe("sparklineWindow", () => {
  test("is fixed at 90 days: from the start of the user's day 90 days back, to now", () => {
    expect(sparklineWindow(now, "UTC")).toEqual({
      from: new Date("2025-12-01T00:00:00.000Z"),
      to: now,
    });
  });

  test("starts at midnight in the user's timezone, across a DST change", () => {
    // 1 March in Berlin is CET (UTC+1); 90 days back is 1 December, also CET.
    expect(sparklineWindow(now, "Europe/Berlin").from.toISOString()).toBe(
      "2025-11-30T23:00:00.000Z",
    );
    // 22:30 on 1 March in Auckland (NZDT, UTC+13): 90 days back is 1 December, also NZDT.
    expect(sparklineWindow(now, "Pacific/Auckland").from.toISOString()).toBe(
      "2025-11-30T11:00:00.000Z",
    );
  });
});

describe("showsTrend", () => {
  test("needs three points in the window: fewer draw a dot or a bare segment, not a shape", () => {
    expect(showsTrend(2)).toBe(false);
    expect(showsTrend(3)).toBe(true);
  });
});
