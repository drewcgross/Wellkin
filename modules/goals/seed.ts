// Public entrypoint (@wellkin/goals/seed): dev-only builders for stories and tests, so fixtures
// match what the module really returns.
import type { Capabilities } from "@wellkin/client";

type Goal = Capabilities["modules.goals.getGoal"]["output"];
type GoalPage = Capabilities["modules.goals.listGoals"]["output"];
type GoalEvents = Capabilities["modules.goals.goalHistory"]["output"];
type GoalMetric = Capabilities["modules.goals.listGoalMetrics"]["output"]["items"][number];
type Point = NonNullable<GoalMetric["latest"]>;

let fixtureCount = 0;

/** The metrics Biometrics offers, as `listGoalMetrics` lists them before any reading or goal. */
const METRICS: readonly GoalMetric[] = [
  {
    id: "modules.biometrics.weight",
    name: "Weight",
    dimension: "mass",
    canonicalUnit: "kg",
    precision: { kg: 0.1, lb: 0.1 },
    limits: { min: { value: 20, unit: "kg" }, max: { value: 400, unit: "kg" } },
    latest: null,
    activeGoalId: null,
  },
  {
    id: "modules.biometrics.body-fat",
    name: "Body fat",
    dimension: "percent",
    canonicalUnit: "percent",
    precision: { percent: 0.1 },
    limits: { min: { value: 0, unit: "percent" }, max: { value: 100, unit: "percent" } },
    latest: null,
    activeGoalId: null,
  },
  {
    id: "modules.biometrics.waist",
    name: "Waist",
    dimension: "length",
    canonicalUnit: "cm",
    precision: { cm: 0.1, in: 0.25 },
    limits: { min: { value: 40, unit: "cm" }, max: { value: 250, unit: "cm" } },
    latest: null,
    activeGoalId: null,
  },
];

/** A point of a metric as metric values return it, in the metric's canonical unit. */
export function pointOf(metricId: string, value: number, takenAt: string): Point {
  const unit = METRICS.find(({ id }) => id === metricId)?.canonicalUnit ?? "";
  return { takenAt, value: { value, unit } };
}

/**
 * What `listGoalMetrics` returns: Biometrics' metrics, each with the latest value and active
 * goal given for it in `state`.
 */
export function goalMetricList(
  state: Partial<Record<string, Partial<Pick<GoalMetric, "latest" | "activeGoalId">>>> = {},
): Capabilities["modules.goals.listGoalMetrics"]["output"] {
  return { items: METRICS.map((metric) => ({ ...metric, ...state[metric.id] })) };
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
