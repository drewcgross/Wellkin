import { describe, expect, test } from "vitest";
import {
  longHistoryGoals,
  pointOf,
  type SeedGoal,
  type SeedGoalContext,
  seedGoalOutputs,
} from "../../seed.ts";

const WEIGHT = "modules.biometrics.weight";
const WAIST = "modules.biometrics.waist";
const anchor = new Date("2026-03-01T09:30:00Z");
const story = { anchor, timeZone: "Europe/Berlin", seed: 3 };
const METRICS = [
  {
    id: WEIGHT,
    dimension: "mass",
    canonicalUnit: "kg",
    limits: { min: 20, max: 400 },
  },
  {
    id: WAIST,
    dimension: "length",
    canonicalUnit: "cm",
    limits: { min: 40, max: 250 },
  },
] as const;
const context: SeedGoalContext = { now: anchor, timeZone: "Europe/Berlin", metrics: METRICS };

function seeded(overrides: Partial<SeedGoal> = {}): SeedGoal {
  return {
    id: "019c0000-0000-7000-8000-000000000001",
    metricId: WEIGHT,
    direction: "at_most",
    target: { value: 176.37, unit: "lb" },
    deadline: "2026-02-20",
    createdAt: new Date("2026-01-10T08:00:00Z"),
    edits: [],
    closed: null,
    ...overrides,
  };
}

describe("goal seed builders", () => {
  test("tell the same story for the same context", () => {
    expect(longHistoryGoals(story)).toEqual(longHistoryGoals(story));
    expect(longHistoryGoals({ ...story, seed: 4 })).not.toEqual(longHistoryGoals(story));
  });

  test("give every goal a distinct UUIDv7 stamped with when it started", () => {
    const goals = longHistoryGoals(story);

    expect(new Set(goals.map(({ id }) => id)).size).toBe(goals.length);
    for (const { id, createdAt } of goals) {
      expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
      expect(Number.parseInt(id.replaceAll("-", "").slice(0, 12), 16)).toBe(createdAt.getTime());
    }
  });
});

describe("seedGoalOutputs", () => {
  test("returns each goal's latest version in the canonical unit, with derived facts", () => {
    const goal = seeded({
      edits: [{ at: new Date("2026-01-20T08:00:00Z"), target: { value: 79, unit: "kg" } }],
      closed: { at: new Date("2026-02-25T18:00:00Z"), note: "  Done  " },
    });
    const values = {
      [WEIGHT]: [
        pointOf(WEIGHT, 81, "2026-01-05T07:00:00.000Z"),
        pointOf(WEIGHT, 78.5, "2026-02-01T07:00:00.000Z"),
        pointOf(WEIGHT, 79.5, "2026-02-24T07:00:00.000Z"),
        pointOf(WEIGHT, 77, "2026-02-27T07:00:00.000Z"),
      ],
    };

    expect(seedGoalOutputs([goal], { ...context, values })).toEqual([
      {
        id: goal.id,
        metricId: WEIGHT,
        kind: "reach",
        direction: "at_most",
        target: { value: 79, unit: "kg" },
        deadline: "2026-02-20",
        state: "closed",
        closingNote: "Done",
        closedAt: "2026-02-25T18:00:00.000Z",
        version: 3,
        createdAt: "2026-01-10T08:00:00.000Z",
        updatedAt: "2026-02-25T18:00:00.000Z",
        deadlinePassed: true,
        progress: {
          available: true,
          current: pointOf(WEIGHT, 79.5, "2026-02-24T07:00:00.000Z"),
          remaining: { value: 0.5, unit: "kg" },
          met: false,
          firstMetAt: "2026-02-01T07:00:00.000Z",
        },
      },
    ]);
  });

  test("converts the entered target to the metric's canonical unit", () => {
    const [output] = seedGoalOutputs([seeded()], context);

    expect(output?.target.unit).toBe("kg");
    expect(output?.target.value).toBeCloseTo(80, 2);
  });

  test.each([
    ["a target outside the limits", { target: { value: 19, unit: "kg" } }, /outside_limits/],
    ["a target in another dimension", { target: { value: 80, unit: "cm" } }, /not a unit/],
    ["a deadline before the day it was set", { deadline: "2026-01-09" }, /in_past/],
    [
      "a deadline edited to before the day of the edit",
      { edits: [{ at: new Date("2026-02-01T08:00:00Z"), deadline: "2026-01-31" }] },
      /in_past/,
    ],
    [
      "a closing note over the maximum",
      { closed: { at: new Date("2026-02-01T08:00:00Z"), note: "x".repeat(501) } },
      /too_long/,
    ],
    [
      "an edit after closing",
      {
        closed: { at: new Date("2026-02-01T08:00:00Z"), note: null },
        edits: [{ at: new Date("2026-02-02T08:00:00Z"), deadline: null }],
      },
      /closed/,
    ],
    ["a metric no module offers", { metricId: "modules.sleep.hours" }, /unknown metric/],
  ] satisfies [string, Partial<SeedGoal>, RegExp][])("refuses %s", (_, overrides, why) => {
    expect(() => seedGoalOutputs([seeded(overrides)], context)).toThrow(why);
  });

  test("refuses a change after the anchor", () => {
    expect(() =>
      seedGoalOutputs(
        [seeded({ closed: { at: new Date("2026-03-02T00:00:00Z"), note: null } })],
        context,
      ),
    ).toThrow(/after the anchor/);
  });

  test("refuses two goals active on one metric at once", () => {
    const first = seeded({ closed: { at: new Date("2026-02-01T00:00:00Z"), note: null } });
    const overlapping = seeded({
      id: "019c0000-0000-7000-8000-000000000002",
      createdAt: new Date("2026-01-31T00:00:00Z"),
      deadline: null,
    });
    const after = { ...overlapping, createdAt: new Date("2026-02-01T00:00:00Z") };

    expect(() => seedGoalOutputs([first, overlapping], context)).toThrow(/already_active/);
    expect(seedGoalOutputs([first, after], context)).toHaveLength(2);
  });
});
