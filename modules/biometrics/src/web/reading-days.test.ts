import { describe, expect, test } from "vitest";
import { readingOf } from "../../seed.ts";
import type { Reading } from "./display.ts";
import { fetchDays, readingRows, type ReadingsRequest } from "./reading-days.ts";

describe("readingRows", () => {
  test("shows a reading's time only on a day in the user's timezone with more than one reading", () => {
    // Auckland is UTC+13 in February: 11:30 UTC is already the next day there.
    const pastMidnight = readingOf("weight", 81, "2026-02-27T11:30:00.000Z");
    const morning = readingOf("weight", 82, "2026-02-26T20:00:00.000Z");
    const earlyMorning = readingOf("weight", 83, "2026-02-26T12:00:00.000Z");

    expect(readingRows([pastMidnight, morning, earlyMorning], "Pacific/Auckland")).toEqual([
      { reading: pastMidnight, showTime: false },
      { reading: morning, showTime: true },
      { reading: earlyMorning, showTime: true },
    ]);
  });
});

/** An in-memory `listReadings` over `readings` (newest first), counting the calls made. */
function fakeList(readings: Reading[]) {
  const calls: ReadingsRequest[] = [];
  const fetchPage = async (request: ReadingsRequest) => {
    calls.push(request);
    const before = request.to;
    const matching = readings.filter(({ takenAt }) => before === undefined || takenAt < before);
    const start = request.cursor === undefined ? 0 : Number(request.cursor);
    const end = start + request.limit;
    return {
      items: matching.slice(start, end),
      nextCursor: end < matching.length ? String(end) : null,
    };
  };
  return { fetchPage, calls };
}

describe("fetchDays", () => {
  const timeZone = "UTC";
  const mar2Evening = readingOf("weight", 80, "2026-03-02T20:00:00.000Z");
  const mar2Morning = readingOf("weight", 80, "2026-03-02T07:00:00.000Z");
  const mar1Evening = readingOf("weight", 81, "2026-03-01T20:00:00.000Z");
  const mar1Noon = readingOf("weight", 81, "2026-03-01T12:00:00.000Z");
  const mar1Morning = readingOf("weight", 81, "2026-03-01T07:00:00.000Z");
  const feb28 = readingOf("weight", 82, "2026-02-28T08:00:00.000Z");
  const all = [mar2Evening, mar2Morning, mar1Evening, mar1Noon, mar1Morning, feb28];

  test("never ends a page part way through a day, and resumes before that day", async () => {
    const { fetchPage } = fakeList(all);

    const first = await fetchDays(fetchPage, { timeZone, limit: 3 });
    const second = await fetchDays(fetchPage, { timeZone, limit: 3, before: first.before });

    expect(first).toEqual({
      readings: [mar2Evening, mar2Morning, mar1Evening, mar1Noon, mar1Morning],
      before: "2026-03-01T00:00:00.000Z",
    });
    expect(second).toEqual({ readings: [feb28], before: null });
  });

  test("has no earlier page once the oldest reading is in", async () => {
    const { fetchPage } = fakeList([mar2Evening, mar2Morning]);

    expect(await fetchDays(fetchPage, { timeZone, limit: 2 })).toEqual({
      readings: [mar2Evening, mar2Morning],
      before: null,
    });
  });

  test("starts the next page at midnight on the user's clock", async () => {
    const { fetchPage } = fakeList([mar2Evening, mar2Morning, feb28]);

    const page = await fetchDays(fetchPage, { timeZone: "Asia/Kathmandu", limit: 1 });

    // 20:00 UTC on 2 March is 01:45 on 3 March in Kathmandu (UTC+5:45).
    expect(page).toEqual({ readings: [mar2Evening], before: "2026-03-02T18:15:00.000Z" });
  });

  test("is empty before the first reading", async () => {
    const { fetchPage, calls } = fakeList([]);

    expect(await fetchDays(fetchPage, { timeZone, limit: 3 })).toEqual({
      readings: [],
      before: null,
    });
    expect(calls).toHaveLength(1);
  });
});
