import { describe, expect, test } from "vitest";
import {
  meters,
  minutes,
  reps,
  seconds,
  secondsPerKilometer,
  toFailure,
} from "../../../seed/routine-steps.ts";
import { BIRD_DOG, PLANK, RUN, SQUAT } from "./draft.fixtures.ts";
import { Aim, aimOf, aimsFor, fieldsFor, withAim } from "./set-aim.ts";

const both = BIRD_DOG.performanceFields;

describe("what a set aims at", () => {
  test.each([
    ["repetitions", SQUAT.performanceFields, ["reps", "to_failure"]],
    ["a hold", PLANK.performanceFields, ["time", "to_failure"]],
    ["either", both, ["reps", "time", "to_failure"]],
    ["how far or how long", RUN.performanceFields, ["distance", "duration"]],
    ["only how long", ["setting", "duration"], ["duration"]],
    ["repetitions or how long", ["repetitions", "duration"], ["reps", "duration", "to_failure"]],
    ["none of them", ["load"], []],
  ])("an exercise that records %s", (_, fields, aims) => {
    expect(aimsFor(fields)).toEqual(aims);
  });

  test("is what its targets say, whatever was chosen; else the choice, else the first", () => {
    expect(aimOf({ targets: { hold: seconds(30) } }, both, Aim.Reps)).toBe("time");
    expect(aimOf({ targets: { repetitions: toFailure } }, both, Aim.Reps)).toBe("to_failure");
    expect(aimOf({ targets: {} }, both, Aim.Time)).toBe("time");
    expect(aimOf({ targets: {} }, both)).toBe("reps");
    expect(aimOf({ targets: {} }, SQUAT.performanceFields, Aim.Time)).toBe("reps");
    expect(aimOf({ targets: {} }, ["load"])).toBeNull();
  });

  test("to failure counts the reps where they are recorded, or keeps a set that is timed", () => {
    expect(withAim({}, Aim.ToFailure, both)).toEqual({ repetitions: toFailure });
    expect(withAim({ hold: seconds(30) }, Aim.ToFailure, both)).toEqual({ hold: toFailure });
    expect(withAim({}, Aim.ToFailure, PLANK.performanceFields)).toEqual({ hold: toFailure });
  });

  test("changing it drops the value it had: 30 s is never 30 reps", () => {
    expect(withAim({ hold: seconds(30) }, Aim.Reps, both)).toEqual({});
    expect(withAim({ repetitions: toFailure }, Aim.Reps, both)).toEqual({});
  });

  test("a set of held repetitions shows both fields", () => {
    const targets = { repetitions: reps(8), hold: seconds(5) };
    expect(fieldsFor({ targets }, both)).toEqual(["repetitions", "hold", "reps-in-reserve"]);
  });

  test("cardio goes by distance or duration, never both, and keeps its pace", () => {
    const run = RUN.performanceFields;
    const pace = secondsPerKilometer(330, 360);
    expect(aimOf({ targets: { duration: minutes(20) } }, run, Aim.Distance)).toBe("duration");
    expect(withAim({ distance: meters(5000), pace }, Aim.Duration, run)).toEqual({ pace });
    expect(withAim({ duration: minutes(20), pace }, Aim.Distance, run)).toEqual({ pace });
    expect(fieldsFor({ targets: { pace } }, run)).toEqual(["distance", "pace"]);
    expect(fieldsFor({ targets: { pace } }, run, Aim.Duration)).toEqual(["duration", "pace"]);
    expect(fieldsFor({ targets: {} }, ["setting", "duration"])).toEqual(["duration", "setting"]);
  });

  test("a set counted in repetitions has no pace, but keeps a distance stated beside them", () => {
    const fields = ["repetitions", "duration", "distance"];
    expect(withAim({ pace: secondsPerKilometer(330) }, Aim.Reps, fields)).toEqual({});
    expect(fieldsFor({ targets: { repetitions: reps(4) } }, fields)).toEqual(["repetitions"]);
    expect(fieldsFor({ targets: { repetitions: reps(4), distance: meters(20) } }, fields)).toEqual([
      "repetitions",
      "distance",
    ]);
  });

  test("reps in reserve have no field beside failure", () => {
    expect(fieldsFor({ targets: { repetitions: toFailure } }, SQUAT.performanceFields)).toEqual([
      "load",
    ]);
  });
});
