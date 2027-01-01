import { coreCatalogue, createTextRenderer } from "@wellkin/core";
import { describe, expect, test } from "vitest";
import { trainingMessages } from "../../../messages.ts";
import type { AvailableEquipment } from "../../equipment-fit.ts";
import type { RoutineMuscles } from "../../routine/routine-muscles.ts";
import type { TrainingText } from "../training-text.ts";
import { OWN_ROUTINES } from "./own-routines.fixtures.ts";
import { LISTED } from "./story-exercises.fixtures.ts";
import { equipmentDetail, musclesLine, shownStatus, STATUS_TEXT } from "./summary-text.ts";
import { timeText } from "./time-text.ts";
import { WELLKIN_ROUTINES } from "./wellkin-routines.fixtures.ts";
import { plain } from "./target-text.ts";

const render = createTextRenderer({ bundled: { ...coreCatalogue, ...trainingMessages } });
const say = (descriptor: TrainingText) => render(descriptor);
const listed: AvailableEquipment = { kind: "items", items: LISTED.map(({ id }) => ({ id })) };
/** Without the marks that hold a value on one line. */

const summaryOf = (name: string) => {
  const found = [...OWN_ROUTINES, ...WELLKIN_ROUTINES].find(({ full }) => full.name === name);
  if (!found) throw new Error(`No story routine is called ${name}`);
  return found.summary;
};
const statusOf = (name: string, available: AvailableEquipment | undefined) => {
  const status = shownStatus(summaryOf(name).equipment, available);
  return status && say(STATUS_TEXT[status]);
};

const FITS = "Fits your equipment";
const NONE = "No equipment";
const MORE = "Additional equipment needed";
const PARTLY = "Equipment not fully specified";
const UNKNOWN = "Muscles not specified";

// Every row of the approved list.
test.each([
  ["Bodyweight circuit", "Abdominals, glutes, quadriceps, and chest", "About 25 min", NONE],
  ["Deadlift day", "Lower back, glutes, hamstrings, forearms +2", "About 45 min", FITS],
  ["Full body one", "Chest, abdominals, upper back, lats +2", "About 30 min", FITS],
  ["Full body three", "Chest, forearms, glutes, quadriceps +1", "About 30 min", FITS],
  ["Full body two", "Shoulders, upper back, glutes, hamstrings +1", "About 30 min", FITS],
  [
    "Full body, spring",
    "Traps, shoulders, chest, abdominals +2 · Some muscles not specified",
    "About 35 min",
    PARTLY,
  ],
  ["Pull day with notes", "Lower back, glutes, hamstrings, forearms +2", "About 40 min", FITS],
  ["Twelve-station circuit", "Glutes, obliques, quadriceps, shoulders +6", "About 40 min", FITS],
  ["Arms and shoulders", "Shoulders, biceps, and forearms", "About 25 min", FITS],
  ["Machines and curls", "Glutes, quadriceps, chest, lats +1", "About 35 min", MORE],
  ["Upper body for runners", "Shoulders, chest, upper back, lats +1", "About 25 min", FITS],
  ["Upper body strength", "Lats, chest, triceps, upper back +1", "About 50 min", FITS],
  ["Upper body superset", "Chest, triceps, upper back, lats +2", "About 35 min", FITS],
  ["Lower body strength", "Glutes, quadriceps, abdominals, hamstrings +1", "About 40 min", FITS],
  ["Back and core", "Abdominals and lower back", "About 20 min", NONE],
  ["Core basics", "Abdominals, obliques, and lower back", "About 20 min", NONE],
  ["Hips and core", "Abductors, abdominals, obliques, and lower back", "About 25 min", NONE],
  ["Easy run", UNKNOWN, "35–45 min", NONE],
  ["First runs", UNKNOWN, "34 min", NONE],
  ["Run/walk intervals", UNKNOWN, "About 50–60 min", NONE],
  ["Saturday long hike", UNKNOWN, "No time estimate", NONE],
  [
    "Hip and shoulder mobility",
    "Stretches shoulders, hip flexors, and glutes",
    "About 15 min",
    NONE,
  ],
  [
    "Boxing and core",
    "Abdominals and obliques · Some muscles not specified",
    "About 50 min",
    PARTLY,
  ],
  [
    "Row, lift and run",
    "Glutes, abdominals, obliques, quadriceps +1 · Some muscles not specified",
    "About 50 min",
    MORE,
  ],
  ["Hill sprints", UNKNOWN, "No time estimate", NONE],
])("%s reads as its row was approved", (name, muscles, time, status) => {
  const summary = summaryOf(name);
  expect(plain(musclesLine(summary.muscles, 4, say))).toBe(muscles);
  expect(plain(timeText(summary.time, { text: render }))).toBe(time);
  expect(statusOf(name, listed)).toBe(status);
});

test("the superset's estimate is counted from its steps, before it is rounded", () => {
  expect(summaryOf("Upper body superset").time).toEqual({
    low: { value: 31 * 60_000, unit: "ms" },
    high: { value: 34 * 60_000, unit: "ms" },
    estimated: true,
  });
});

test("a narrow row names three muscles", () => {
  expect(plain(musclesLine(summaryOf("Bodyweight circuit").muscles, 3, say))).toBe(
    "Abdominals, glutes, quadriceps +1",
  );
});

test("muscles that are all secondary are said to be", () => {
  const muscles: RoutineMuscles = {
    stretches: false,
    primary: [],
    primarySets: [],
    secondary: ["calves"],
    unspecified: [],
    uncounted: [],
  };
  expect(musclesLine(muscles, 4, say)).toBe("Secondary: calves");
});

const minutesText = (low: number, high: number, estimated: boolean) =>
  plain(
    timeText(
      {
        low: { value: low * 60_000, unit: "ms" },
        high: { value: high * 60_000, unit: "ms" },
        estimated,
      },
      { text: render },
    ),
  );

describe("a time past an hour", () => {
  test.each([
    [60, 60, "About 1 h"],
    [75, 75, "About 1 h 15 min"],
    [55, 65, "About 55 min–1 h 5 min"],
    [70, 80, "About 1 h 10 min–1 h 20 min"],
  ])("from %d to %d minutes", (low, high, text) => {
    expect(minutesText(low, high, true)).toBe(text);
  });
});

describe("a time its steps set", () => {
  test.each([
    [0.25, 0.25, "0:15"],
    [0.25, 0.75, "0:15–0:45"],
    [1, 1, "1 min"],
    [1.5, 2, "1:30–2:00"],
    [34.5, 34.5, "34:30"],
    [75, 75, "75 min"],
  ])("from %d to %d minutes", (low, high, text) => {
    expect(minutesText(low, high, false)).toBe(text);
  });
});

const detailOf = (name: string, available: AvailableEquipment) =>
  equipmentDetail(summaryOf(name).equipment, available, say);

describe("equipment", () => {
  test("no fit is claimed before the user's equipment is known", () => {
    expect(statusOf("Upper body superset", undefined)).toBeNull();
    expect(statusOf("Bodyweight circuit", undefined)).toBe(NONE);
    expect(statusOf("Boxing and core", undefined)).toBe(PARTLY);
  });

  test("nor while the user hasn't listed any", () => {
    expect(statusOf("Upper body superset", { kind: "notSetUp" })).toBe("Equipment needed");
    expect(statusOf("Bodyweight circuit", { kind: "notSetUp" })).toBe(NONE);
  });

  test("what is missing comes before the rest", () => {
    expect(detailOf("Machines and curls", listed)).toEqual({
      missing: "Not in your equipment: leg press machine and lat pulldown machine or cable station",
      rest: "Bench, adjustable bench or elevated surface and dumbbells",
    });
  });

  test("nothing is missing from equipment that isn't listed", () => {
    expect(detailOf("Upper body superset", { kind: "notSetUp" })).toEqual({
      missing: null,
      rest: "Barbell, bench or adjustable bench, and adjustable squat stand",
    });
  });

  test("an exercise that doesn't say what it needs is mentioned", () => {
    expect(detailOf("Boxing and core", listed)).toEqual({
      missing: null,
      rest: "Some exercises don't say what they need.",
    });
  });
});
