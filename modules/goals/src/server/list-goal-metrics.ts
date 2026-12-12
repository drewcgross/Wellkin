import { Dimension } from "@wellkin/core";
import { defineCapability } from "@wellkin/core/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { GoalState } from "../goal-terms.ts";
import { listMetrics, readValues } from "./metric-reads.ts";
import { goal } from "./schema.ts";

const quantity = z.object({ value: z.number(), unit: z.string() });

const goalMetric = z.object({
  id: z.string().meta({ description: "The metric id, e.g. `modules.biometrics.weight`." }),
  name: z.string().meta({ description: "Display name in the user's language." }),
  dimension: z.enum(Object.values(Dimension)),
  canonicalUnit: z.string(),
  precision: z.record(z.string(), z.number()),
  limits: z
    .object({ min: quantity, max: quantity })
    .nullable()
    .meta({ description: "The range a target must be within, if the metric has one." }),
  latest: z
    .object({ takenAt: z.string(), value: quantity })
    .nullable()
    .meta({ description: "The metric's latest value, in its canonical unit; null if none." }),
  activeGoalId: z
    .string()
    .nullable()
    .meta({ description: "The metric's active goal, if it has one: a metric has at most one." }),
});

export const listGoalMetrics = defineCapability({
  id: "modules.goals.listGoalMetrics",
  kind: "query",
  description:
    "List every metric a goal can be set on (all of `core.metrics.list`), each with its dimension, canonical unit, display precision, the range a target must be within, its latest value and the id of its active goal, if any. A metric with an active goal takes no new one until that goal is closed.",
  input: z.strictObject({}),
  output: z.object({ items: z.array(goalMetric) }),
  async handler(ctx) {
    const metrics = [...(await listMetrics(ctx)).values()];
    const active = await ctx.db
      .select({ id: goal.id, metricId: goal.metricId })
      .from(goal)
      .where(and(eq(goal.userId, ctx.userId), eq(goal.state, GoalState.Active)));
    const activeByMetric = new Map(active.map(({ id, metricId }) => [metricId, id]));
    const items = [];
    // One read per metric, sequential because nested reads share the transaction: each metric's
    // latest value comes only through its own module's capability (ADR 0001).
    for (const metric of metrics) {
      const latest = await readValues(ctx, metric, { last: 1 });
      items.push({
        id: metric.id,
        name: metric.name,
        dimension: metric.dimension,
        canonicalUnit: metric.canonicalUnit,
        precision: metric.precision,
        limits: metric.limits,
        latest: latest?.[0] ?? null,
        activeGoalId: activeByMetric.get(metric.id) ?? null,
      });
    }
    return { items };
  },
});
