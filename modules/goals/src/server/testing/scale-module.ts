import { fileURLToPath } from "node:url";
import {
  type DeclaredMetric,
  defineCapability,
  type MetricDeclaration,
  metricValuesInput,
  metricValuesOutput,
  type ServerModule,
  scaleUnit,
  userMetricsInput,
  userMetricsOutput,
} from "@wellkin/core/server";
import { CapabilityError, ErrorCode } from "@wellkin/core";

// Test only. Goals reads metrics through core's registry and other modules' capabilities, and
// may not import another module (ADR 0001), so its tests stand a minimal metric-offering module
// in for Biometrics: points live in memory and tests record them directly.

interface Point {
  takenAt: string;
  value: number;
}

const METRICS: readonly MetricDeclaration[] = [
  {
    id: "modules.scale.weight",
    name: "modules.scale.weight",
    dimension: "mass",
    canonicalUnit: "kg",
    precision: { kg: 0.1, lb: 0.1 },
    limits: { min: 20, max: 400 },
    kind: "level",
    values: "modules.scale.metricValues",
  },
  {
    id: "modules.scale.body-fat",
    name: "modules.scale.body-fat",
    dimension: "percent",
    canonicalUnit: "percent",
    precision: { percent: 0.1 },
    limits: { min: 0, max: 100 },
    kind: "level",
    values: "modules.scale.metricValues",
  },
  {
    // A metric with no plausible range.
    id: "modules.scale.reach",
    name: "modules.scale.reach",
    dimension: "length",
    canonicalUnit: "cm",
    precision: { cm: 0.1, in: 0.25 },
    kind: "level",
    values: "modules.scale.metricValues",
  },
];

export interface ScaleModule {
  module: ServerModule;
  /** Stores a point of `metricId` for `userId`, in the metric's canonical unit. */
  record(userId: string, metricId: string, value: number, takenAt: string): void;
  /** Offers `metric` to `userId` alone, as a custom measurement; again with the same id replaces it. */
  declare(userId: string, metric: DeclaredMetric): void;
}

const unitOf = (metric: DeclaredMetric) =>
  "scale" in metric ? scaleUnit(metric.scale) : metric.canonicalUnit;

const keyOf = (userId: string, metricId: string) => `${userId} ${metricId}`;

export function createScaleModule(): ScaleModule {
  const points = new Map<string, Point[]>();
  const declared = new Map<string, Map<string, DeclaredMetric>>();

  const metricValues = defineCapability({
    id: "modules.scale.metricValues",
    kind: "query",
    description: "Return the stand-in metric's points.",
    input: metricValuesInput,
    output: metricValuesOutput,
    async handler(ctx, { metricId, from, to, last }) {
      const metric =
        METRICS.find(({ id }) => id === metricId) ?? declared.get(ctx.userId)?.get(metricId);
      if (!metric) throw new CapabilityError(ErrorCode.NotFound, "No such metric", { metricId });
      const unit = unitOf(metric);
      const inWindow = (points.get(keyOf(ctx.userId, metricId)) ?? [])
        .filter(
          ({ takenAt }) =>
            (from === undefined || takenAt >= from) && (to === undefined || takenAt < to),
        )
        .toSorted((a, b) => a.takenAt.localeCompare(b.takenAt));
      return inWindow
        .slice(last === undefined ? 0 : -last)
        .map(({ takenAt, value }) => ({ takenAt, value: { value, unit } }));
    },
  });

  const userMetrics = defineCapability({
    id: "modules.scale.userMetrics",
    kind: "query",
    description: "Return the metrics declared for the user alone.",
    input: userMetricsInput,
    output: userMetricsOutput,
    handler: async (ctx) => ({ items: [...(declared.get(ctx.userId)?.values() ?? [])] }),
  });

  return {
    module: {
      id: "scale",
      name: "modules.scale.name",
      schema: "mod_scale",
      migrations: fileURLToPath(new URL("./scale-migrations", import.meta.url)),
      capabilities: [metricValues, userMetrics],
      metrics: METRICS,
      userMetrics: userMetrics.id,
      messages: {
        "modules.scale.name": "Scale",
        "modules.scale.weight": "Weight",
        "modules.scale.body-fat": "Body fat",
        "modules.scale.reach": "Reach",
      },
    },
    record(userId, metricId, value, takenAt) {
      const key = keyOf(userId, metricId);
      points.set(key, [
        ...(points.get(key) ?? []),
        { takenAt: new Date(takenAt).toISOString(), value },
      ]);
    },
    declare(userId, metric) {
      declared.set(userId, new Map(declared.get(userId)).set(metric.id, metric));
    },
  };
}
