/* oxlint-disable -- PROTOTYPE (issue 295): throwaway, never merged. */
import { describe, expect, it } from "vitest";
import { estimate } from "./estimate.ts";
import { blankPrescription, exerciseStep, member, series, workSet } from "./model.ts";
import { moveIntoSeries, removeStep, seriesLabel } from "./operations.ts";
import { toFinish } from "./readiness.ts";
import { setsSummary } from "./summary.ts";
import { formatEstimate, stepTime, tidyTime } from "./time.ts";
import { EX } from "./fixtures.ts";

describe("time", () => {
  it.each([
    ["90", "split", "1:30"],
    ["5", "split", "5 min"],
    ["2-3", "split", "2–3 min"],
    ["60-90", "split", "1:00–1:30"],
    ["45", "seconds", "0:45"],
    ["10", "minutes", "10 min"],
    ["1:75", "split", "1:75"],
    ["75", "minutes", "75 min"],
  ] as const)("tidies %s (%s) to %s", (typed, bare, shown) => {
    expect(tidyTime(typed, bare)).toBe(shown);
  });

  it("steps a range as a whole and empties at zero", () => {
    expect(stepTime("1:30", 15)).toBe("1:45");
    expect(stepTime("1–2 min", -15)).toBe("0:45–1:45");
    expect(stepTime("0:15", -15)).toBe("");
  });

  it("shows estimates past an hour in hours and minutes", () => {
    expect(formatEstimate({ min: 4500, max: 4500 })).toBe("1 h 15 min");
  });
});

describe("estimates", () => {
  const p = (init: Partial<ReturnType<typeof blankPrescription>>) => ({
    ...blankPrescription(),
    ...init,
  });
  it("gives duration from distance and pace", () => {
    expect(
      estimate(EX.run, p({ distance: "400", pace: "4:30–5:00" }), "distance", "metric", true)?.text,
    ).toBe("Estimated duration: 1:48–2:00");
    expect(
      estimate(EX.trackRun, p({ distance: "400", pace: "7:15–8:00" }), "distance", "imperial", true)
        ?.text,
    ).toBe("Estimated duration: 1:48–1:59");
  });
  it("gives distance from duration and pace", () => {
    const e = estimate(
      EX.run,
      p({ duration: "12–15 min", pace: "5:30–6:00" }),
      "duration",
      "metric",
      false,
    );
    expect(e?.text).toBe("Estimated distance: 2.0–2.7 km");
    expect(e?.spoken).toBe("Estimated distance: 2.0 to 2.7 kilometres");
  });
  it("shows nothing without pace", () => {
    expect(estimate(EX.hike, p({ distance: "12" }), "distance", "metric", false)).toBeNull();
  });
});

describe("the draft", () => {
  it("lists what is left to finish", () => {
    expect(
      toFinish({ id: "r", name: "", level: "", description: null, note: null, steps: [] }).map(
        (t) => t.label,
      ),
    ).toEqual(["Name the routine", "Add an exercise"]);
  });

  it("names a series by its shape", () => {
    expect(seriesLabel(series([member(EX.bench), member(EX.row)]))).toBe("Superset");
    expect(seriesLabel(series([member(EX.run), member(EX.walk)]))).toBe("Intervals");
    expect(seriesLabel(series([member(EX.pushUp), member(EX.squat), member(EX.plank)]))).toBe(
      "Series",
    );
  });

  it("drops warm-up sets when an exercise moves into a series, and says so", () => {
    const squat = exerciseStep(EX.backSquat, {
      sets: [
        workSet({ warmUp: true }),
        workSet({ warmUp: true }),
        workSet({ reps: "5", load: "80" }),
      ],
    });
    const s = series([member(EX.bench), member(EX.row)]);
    const moved = moveIntoSeries(
      { id: "r", name: "x", level: "", description: null, note: null, steps: [s, squat] },
      squat.id,
      s.id,
    );
    expect(moved.message).toBe(
      "Barbell back squat moved into #1 - Superset. Its 2 warm-up sets were removed.",
    );
  });

  it("says what was removed", () => {
    const step = exerciseStep(EX.pushUp);
    expect(
      removeStep(
        { id: "r", name: "x", level: "", description: null, note: null, steps: [step] },
        step.id,
      ).message,
    ).toBe("Push-up removed");
  });

  it("summarizes customized sets", () => {
    const step = exerciseStep(EX.hipThrust, {
      sets: [
        workSet({ warmUp: true, reps: "10", load: "40", recovery: "2 min" }),
        workSet({ reps: "8", load: "80", rir: "2", recovery: "2 min", note: "Pause" }),
        workSet({ reps: "8", load: "80", rir: "2", recovery: "2 min" }),
        workSet({ reps: "8", load: "80", rir: "2" }),
      ],
    });
    expect(setsSummary(step)).toEqual([
      "1 × 10 reps · 40 kg",
      "3 × 8 reps · 80 kg · 2 RIR",
      "Recovery 2 min between sets",
      "1 note",
    ]);
  });
});
