// Public entrypoint (@wellkin/goals/seed): dev-only builders for stories and tests, so fixtures
// match what the module really returns.
import type { Capabilities } from "@wellkin/client";

type Goal = Capabilities["modules.goals.getGoal"]["output"];
type GoalPage = Capabilities["modules.goals.listGoals"]["output"];
type GoalEvents = Capabilities["modules.goals.goalHistory"]["output"];
type MetricList = Capabilities["core.metrics.list"]["output"];
type Metric = MetricList["items"][number];
type Point = Capabilities["modules.goals.goalValues"]["output"][number];

let fixtureCount = 0;

/** The metrics Biometrics offers, as `core.metrics.list` lists them. */
const METRICS: readonly Metric[] = [
  {
    id: "modules.biometrics.weight",
    name: "Weight",
    dimension: "mass",
    canonicalUnit: "kg",
    precision: { kg: 0.1, lb: 0.1 },
    limits: { min: { value: 20, unit: "kg" }, max: { value: 400, unit: "kg" } },
    kind: "level",
    values: "modules.biometrics.metricValues",
  },
  {
    id: "modules.biometrics.body-fat",
    name: "Body fat",
    dimension: "percent",
    canonicalUnit: "percent",
    precision: { percent: 0.1 },
    limits: { min: { value: 0, unit: "percent" }, max: { value: 100, unit: "percent" } },
    kind: "level",
    values: "modules.biometrics.metricValues",
  },
  {
    id: "modules.biometrics.waist",
    name: "Waist",
    dimension: "length",
    canonicalUnit: "cm",
    precision: { cm: 0.1, in: 0.25 },
    limits: { min: { value: 40, unit: "cm" }, max: { value: 250, unit: "cm" } },
    kind: "level",
    values: "modules.biometrics.metricValues",
  },
  {
    // A scale: whole numbers from 0 to 10, with no dimension.
    id: "modules.biometrics.pain",
    name: "Pain",
    dimension: null,
    canonicalUnit: "scale:0-10",
    precision: { "scale:0-10": 1 },
    limits: { min: { value: 0, unit: "scale:0-10" }, max: { value: 10, unit: "scale:0-10" } },
    kind: "level",
    values: "modules.biometrics.metricValues",
  },
];

/** A point of a metric as metric values return it, in the metric's canonical unit. */
export function pointOf(metricId: string, value: number, takenAt: string): Point {
  const unit = METRICS.find(({ id }) => id === metricId)?.canonicalUnit ?? "";
  return { takenAt, value: { value, unit } };
}

/** What `core.metrics.list` returns while Biometrics is registered: its metrics. */
export function metricList(): MetricList {
  return { items: [...METRICS] };
}

/**
 * An active reach-a-value goal as `getGoal`/`listGoals` return it, with a distinct UUIDv7 id. Its
 * progress defaults to no values yet; pass `progress` for others.
 */
export function goalOf(
  metricId: string,
  direction: Goal["direction"],
  target: number,
  createdAt: string,
  overrides: Partial<Omit<Goal, "metricId" | "direction" | "target" | "createdAt">> = {},
): Goal {
  fixtureCount += 1;
  return {
    id: `019ca8bb-b5c0-7000-9000-${fixtureCount.toString(16).padStart(12, "0")}`,
    metricId,
    kind: "reach",
    direction,
    target: pointOf(metricId, target, createdAt).value,
    deadline: null,
    state: "active",
    closingNote: null,
    closedAt: null,
    version: 1,
    createdAt,
    updatedAt: createdAt,
    deadlinePassed: false,
    progress: { available: true, current: null, remaining: null, met: false, firstMetAt: null },
    ...overrides,
  };
}

/** A last `listGoals` page holding `items`. */
export function goalPage(...items: Goal[]): GoalPage {
  return { items, nextCursor: null };
}

/** What `goalHistory` returns: `events`, given newest first. */
export function goalEventsOf(...events: GoalEvents["items"]): GoalEvents {
  return { items: events };
}

// Seed builders (spec #21 "Seed"): each persona's goals as a story told relative to an anchor,
// checked with the module's rules, written by the dev seed and reused by MSW fixtures.
export type { SeedGoal, SeedGoalEdit, SeedMetric } from "./src/seed/seed-goal.ts";
export type { GoalStory, GoalStoryContext } from "./src/seed/stories.ts";
export { edgeGoals, imperialGoals, longHistoryGoals } from "./src/seed/stories.ts";
export type { SeedGoalContext } from "./src/seed/write-goals.ts";
export { seedGoalOutputs, writeSeedGoals } from "./src/seed/write-goals.ts";
