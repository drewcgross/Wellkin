import { CapabilityError, ErrorCode } from "@wellkin/core";
import type { CapabilityContext } from "@wellkin/core/server";
import type { GoalRow } from "./goal.ts";
import { findMetric, type Metric } from "./metric-reads.ts";

/**
 * The goal's metric, or `unavailable` while no registered module offers it as the goal was set:
 * such a goal is kept read-only (spec #21 "Unavailable metric"). A canonical unit never changes,
 * so a different one means the metric is not the goal's.
 */
export async function goalMetric(ctx: CapabilityContext<"user">, row: GoalRow): Promise<Metric> {
  const metric = await findMetric(ctx, row.metricId);
  if (metric.canonicalUnit !== row.targetUnit) {
    throw new CapabilityError(ErrorCode.Unavailable, "No registered module offers this metric", {
      metricId: row.metricId,
    });
  }
  return metric;
}
