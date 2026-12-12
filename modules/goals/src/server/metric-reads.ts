import { CapabilityError, Dimension, ErrorCode } from "@wellkin/core";
import type { CapabilityContext } from "@wellkin/core/server";
import { z } from "zod";

// How Goals reads other modules' data: only through core's registry and the declaring module's
// capabilities, via `ctx.invoke` (ADR 0001). Nothing here knows which module offers a metric.

const quantity = z.object({ value: z.number(), unit: z.string() });

const metricList = z.object({
  items: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      dimension: z.enum(Object.values(Dimension)),
      canonicalUnit: z.string(),
      precision: z.record(z.string(), z.number()),
      limits: z.object({ min: quantity, max: quantity }).nullable(),
      values: z.string(),
    }),
  ),
});
export type Metric = z.infer<typeof metricList>["items"][number];

const points = z.array(z.object({ takenAt: z.string(), value: quantity }));
export type Point = z.infer<typeof points>[number];

const prefs = z.object({ timeZone: z.string() });

/** The value of a nested read that cannot fail by contract; any failure is a defect. */
function expectOk(result: Awaited<ReturnType<CapabilityContext["invoke"]>>, what: string) {
  if (!result.ok) throw new Error(`${what} failed with ${result.error.code}`);
  return result.value;
}

/** Every metric the registered modules offer, by id. */
export async function listMetrics(ctx: CapabilityContext<"user">): Promise<Map<string, Metric>> {
  const list = metricList.parse(
    expectOk(await ctx.invoke("core.metrics.list", {}), "core.metrics.list"),
  );
  return new Map(list.items.map((metric) => [metric.id, metric]));
}

/** The metric `metricId`, or `unavailable` when no registered module offers it. */
export async function findMetric(
  ctx: CapabilityContext<"user">,
  metricId: string,
): Promise<Metric> {
  const metric = (await listMetrics(ctx)).get(metricId);
  if (!metric) {
    throw new CapabilityError(ErrorCode.Unavailable, "No registered module offers this metric", {
      metricId,
    });
  }
  return metric;
}

/** The user's IANA timezone, which sets their calendar days. */
export async function userTimeZone(ctx: CapabilityContext<"user">): Promise<string> {
  return prefs.parse(expectOk(await ctx.invoke("core.prefs.get", {}), "core.prefs.get")).timeZone;
}

export interface ValuesWindow {
  from?: string;
  to?: string;
  last?: number;
}

/**
 * The metric's values in `window`, oldest first, through its module's values capability; `null`
 * when that module has gone dark since the metric was listed. Other failures are defects, except
 * a window over the metric-values cap, which fails the caller the same way.
 */
export async function readValues(
  ctx: CapabilityContext<"user">,
  metric: Pick<Metric, "id" | "values">,
  window: ValuesWindow,
): Promise<Point[] | null> {
  const result = await ctx.invoke(metric.values, { metricId: metric.id, ...window });
  if (result.ok) return points.parse(result.value);
  if (result.error.code === ErrorCode.Unavailable) return null;
  if (result.error.code === ErrorCode.RuleViolation) {
    throw new CapabilityError(ErrorCode.RuleViolation, result.error.message, result.error.details);
  }
  throw new Error(`${metric.values} failed with ${result.error.code}`);
}
