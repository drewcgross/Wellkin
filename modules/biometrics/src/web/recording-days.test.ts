import { describe, expect, test } from "vitest";
import { readingOf, recordingOf } from "../../seed.ts";
import { recordingDays } from "./recording-days.ts";

describe("recordingDays", () => {
  test("groups newest-first recordings under the day each was collected in the user's timezone", () => {
    // Auckland is UTC+13 in February: 11:30 UTC is already the next day there.
    const pastMidnight = recordingOf([readingOf("weight", 81, "2026-02-27T11:30:00.000Z")]);
    const morning = recordingOf([readingOf("weight", 82, "2026-02-26T20:00:00.000Z")]);
    const earlyMorning = recordingOf([readingOf("waist", 90, "2026-02-26T12:00:00.000Z")]);

    expect(recordingDays([pastMidnight, morning, earlyMorning], "Pacific/Auckland")).toEqual([
      { day: "2026-02-28", recordings: [pastMidnight] },
      { day: "2026-02-27", recordings: [morning, earlyMorning] },
    ]);
  });

  test("has no days without recordings", () => {
    expect(recordingDays([], "UTC")).toEqual([]);
  });
});
