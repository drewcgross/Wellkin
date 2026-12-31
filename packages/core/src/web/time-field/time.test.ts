import { describe, expect, test } from "vitest";
import { coreCatalogue } from "../../text/core-catalogue.ts";
import { createTextRenderer } from "../../text/translator.ts";
import {
  formatTime as formatTimeWith,
  parseTime,
  seconds,
  stepTime,
  TIME_STEP,
  TimeKind,
  type TimeValue,
} from "./time.ts";

const text = createTextRenderer({ bundled: coreCatalogue });
const formatTime = (value: TimeValue | null, kind: TimeKind) => formatTimeWith(value, kind, text);
/** `low` to `high` seconds. */
const range = (low: number, high: number) => ({ low: seconds(low), high: seconds(high) });

/** What a field shows once it tidies `typed`: the formatted time, or the text left as typed. */
function tidied(typed: string, kind: TimeKind): string {
  const entry = parseTime(typed, kind);
  if (entry.kind === "not-a-time") return `not a time: ${typed}`;
  return formatTime(entry.kind === "time" ? entry.time : null, kind);
}

const everyKindButPace = Object.values(TimeKind).filter((kind) => kind !== TimeKind.Pace);

describe("typed text becomes the tidy form, in every field kind", () => {
  test.each([
    ["5 min", "5 min"],
    ["5m", "5 min"],
    ["5 minutes", "5 min"],
    ["5:00", "5 min"],
    ["90s", "1:30"],
    ["90 sec", "1:30"],
    ["45 sec", "0:45"],
    ["1:30", "1:30"],
    ["1.5 min", "1:30"],
    ["1,5 min", "1:30"],
    ["1,200 s", "20 min"],
    ["1,2000 s", "not a time: 1,2000 s"],
    ["1:30 min", "1:30"],
    ["2-3 min", "2–3 min"],
    ["2 to 3 min", "2–3 min"],
    ["2 – 3 min", "2–3 min"],
    ["60-90s", "1:00–1:30"],
    ["1-1:30", "1:00–1:30"],
    ["3-2 min", "2–3 min"],
    ["1h", "60 min"],
    ["1:15:00", "75 min"],
    ["0", ""],
  ])("%s → %s", (typed, shown) => {
    for (const kind of everyKindButPace) expect(tidied(typed, kind)).toBe(shown);
  });
});

test("blank text and extra space read as typed", () => {
  for (const kind of everyKindButPace) {
    expect(tidied("", kind)).toBe("");
    expect(tidied("   ", kind)).toBe("");
    expect(tidied("0:00", kind)).toBe("");
    expect(tidied("  5   MIN ", kind)).toBe("5 min");
    expect(tidied("2-2 min", kind)).toBe("2 min");
    expect(tidied("75:30", kind)).toBe("75:30");
  }
});

describe("text that isn't a time stays as typed", () => {
  test.each(["abc", "1:75", "1:7", "5 parsecs", "1-2-3", "-5", "5 min-", "1:60:00", "1:15:00 h"])(
    "%s",
    (typed) => {
      for (const kind of Object.values(TimeKind)) {
        expect(parseTime(typed, kind)).toEqual({ kind: "not-a-time" });
      }
    },
  );
});

describe("a bare number is read by the field's kind", () => {
  test.each([
    [TimeKind.Minutes, "5", "5 min"],
    [TimeKind.Minutes, "90", "90 min"],
    [TimeKind.Minutes, "75", "75 min"],
    [TimeKind.Minutes, "45", "45 min"],
    [TimeKind.Minutes, "2", "2 min"],
    [TimeKind.Minutes, "1.5", "1:30"],
    [TimeKind.Seconds, "45", "0:45"],
    [TimeKind.Seconds, "90", "1:30"],
    [TimeKind.Seconds, "2", "0:02"],
    [TimeKind.Recovery, "90", "1:30"],
    [TimeKind.Recovery, "15", "0:15"],
    [TimeKind.Recovery, "14", "14 min"],
    [TimeKind.Recovery, "2", "2 min"],
    [TimeKind.Pace, "6", "6:00"],
  ])("%s field: %s → %s", (kind, typed, shown) => {
    expect(tidied(typed, kind)).toBe(shown);
  });

  test("a unit typed with the number overrides the field's kind", () => {
    expect(tidied("45 s", TimeKind.Minutes)).toBe("0:45");
    expect(tidied("2 min", TimeKind.Seconds)).toBe("2 min");
    expect(tidied("90 min", TimeKind.Recovery)).toBe("90 min");
  });
});

describe("in a range, the larger number decides, and a colon makes bare numbers minutes", () => {
  test.each([
    [TimeKind.Recovery, "60-90", "1:00–1:30"],
    [TimeKind.Recovery, "10-20", "0:10–0:20"],
    [TimeKind.Recovery, "2-3", "2–3 min"],
    [TimeKind.Recovery, "1-1:30", "1:00–1:30"],
    [TimeKind.Recovery, "1:30-2", "1:30–2:00"],
    [TimeKind.Seconds, "1-1:30", "1:00–1:30"],
    [TimeKind.Seconds, "30-45", "0:30–0:45"],
    [TimeKind.Recovery, "30-45", "0:30–0:45"],
    [TimeKind.Minutes, "5-10", "5–10 min"],
    [TimeKind.Minutes, "2-3", "2–3 min"],
    [TimeKind.Minutes, "1:30-2", "1:30–2:00"],
  ])("%s field: %s → %s", (kind, typed, shown) => {
    expect(tidied(typed, kind)).toBe(shown);
  });

  test("ranges come back smallest first, and equal ends are one time", () => {
    expect(parseTime("90-60s", TimeKind.Recovery)).toEqual({
      kind: "time",
      time: range(60, 90),
    });
    expect(parseTime("1:30-90s", TimeKind.Recovery)).toEqual({ kind: "time", time: seconds(90) });
  });
});

test("a value is whole seconds, in milliseconds; empty is null and never 0", () => {
  expect(parseTime("1:30", TimeKind.Recovery)).toEqual({
    kind: "time",
    time: { value: 90_000, unit: "ms" },
  });
  expect(parseTime("1.33 min", TimeKind.Minutes)).toEqual({ kind: "time", time: seconds(80) });
  expect(parseTime("0", TimeKind.Minutes)).toEqual({ kind: "empty" });
  expect(formatTime(null, TimeKind.Minutes)).toBe("");
});

describe("display follows COPY_VOICE", () => {
  test.each<[TimeValue, string]>([
    [seconds(300), "5 min"],
    [seconds(60), "1 min"],
    [seconds(90), "1:30"],
    [seconds(45), "0:45"],
    [range(120, 180), "2–3 min"],
    [range(60, 90), "1:00–1:30"],
    [range(90, 120), "1:30–2:00"],
    [range(30, 45), "0:30–0:45"],
    [seconds(4500), "75 min"],
    [seconds(4530), "75:30"],
    [range(600, 750), "10:00–12:30"],
  ])("%j → %s", (value, shown) => {
    for (const kind of everyKindButPace) expect(formatTime(value, kind)).toBe(shown);
  });

  test("pace is always the colon form, never 6 min", () => {
    expect(formatTime(seconds(360), TimeKind.Pace)).toBe("6:00");
    expect(formatTime(range(330, 360), TimeKind.Pace)).toBe("5:30–6:00");
    expect(tidied("5:30-6", TimeKind.Pace)).toBe("5:30–6:00");
    expect(tidied("6 min", TimeKind.Pace)).toBe("6:00");
  });
});

describe("plus and minus step 15 seconds", () => {
  test("one step is 15 seconds", () => {
    expect(TIME_STEP).toEqual({ value: 15_000, unit: "ms" });
  });

  test("display follows the rules after every press: 1:45 → 2 min → 2:15", () => {
    const shown: string[] = [];
    let value: TimeValue | null = seconds(105);
    for (let press = 0; press < 2; press++) {
      value = stepTime(value, 1);
      shown.push(formatTime(value, TimeKind.Recovery));
    }
    expect(shown).toEqual(["2 min", "2:15"]);
  });

  test("a range moves as a whole: 1:00–1:30 → 1:15–1:45", () => {
    expect(stepTime(range(60, 90), 1)).toEqual(range(75, 105));
    expect(stepTime(range(60, 90), -1)).toEqual(range(45, 75));
  });

  test("never below zero: reaching zero empties the field", () => {
    expect(stepTime(seconds(15), -1)).toBeNull();
    expect(stepTime(seconds(10), -1)).toBeNull();
    expect(stepTime(null, -1)).toBeNull();
    expect(stepTime(range(0, 15), -1)).toBeNull();
    expect(stepTime(range(10, 45), -1)).toEqual(range(0, 30));
  });

  test("plus on an empty field starts at 0:15", () => {
    expect(formatTime(stepTime(null, 1), TimeKind.Recovery)).toBe("0:15");
  });
});
