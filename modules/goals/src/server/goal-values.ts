import { CapabilityError, ErrorCode } from "@wellkin/core";
import { defineCapability, metricValuesOutput } from "@wellkin/core/server";
import { z } from "zod";
import { findOwnGoal, goalId } from "./goal-store.ts";
import { listMetrics, readValues } from "./metric-reads.ts";

export const goalValues = defineCapability({
  id: "modules.goals.goalValues",
  kind: "query",
  description:
    "Return the values of one of the user's goals' metric taken from `from` (inclusive) to `to` (exclusive), oldest first, as raw points in the metric's canonical unit: the series to chart against the goal's target. Read through the metric's own values capability, so a window over its point cap fails with rule_violation (`too_many_points`). Fails with not_found if there is no such goal and with unavailable while the metric's module is.",
  input: z.strictObject({
    id: goalId,
    from: z.iso
      .datetime()
      .optional()
      .meta({ description: "Only values at or after this ISO UTC instant; omit for all." }),
    to: z.iso
      .datetime()
      .optional()
      .meta({ description: "Only values before this ISO UTC instant; omit for all." }),
  }),
  output: metricValuesOutput,
  async handler(ctx, { id, from, to }) {
    const row = await findOwnGoal(ctx, id);
    const metric = (await listMetrics(ctx)).get(row.metricId);
    const values =
      metric && metric.canonicalUnit === row.targetUnit
        ? await readValues(ctx, metric, {
            ...(from === undefined ? {} : { from }),
            ...(to === undefined ? {} : { to }),
          })
        : null;
    if (values === null) {
      throw new CapabilityError(ErrorCode.Unavailable, "The goal's metric is unavailable", {
        metricId: row.metricId,
      });
    }
    return values;
  },
});
