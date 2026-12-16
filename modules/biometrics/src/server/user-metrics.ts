import {
  type DeclaredMetric,
  defineCapability,
  MetricKind,
  userMetricsInput,
  userMetricsOutput,
} from "@wellkin/core/server";
import { metricIdOf } from "../catalogue.ts";
import { ownMeasurements } from "./measurements.ts";
import { METRIC_VALUES } from "./metric-values.ts";

/**
 * `modules.biometrics.listUserMetrics` (`ServerModule.userMetrics`): each of the user's custom
 * measurements as a `level` metric, or a scale metric on its current bounds, named with the user's
 * own text. A scale's new bounds are a new unit, so a goal set on the old ones becomes unavailable. Core lists them after the
 * standard measurements' metrics.
 */
export const listUserMetrics = defineCapability({
  id: "modules.biometrics.listUserMetrics",
  kind: "query",
  description:
    "List the metrics Biometrics offers only the user: one per custom measurement they made, oldest first, named with their own text; a scale metric on its current bounds for a custom scale. Values come from `modules.biometrics.metricValues`.",
  input: userMetricsInput,
  output: userMetricsOutput,
  async handler(ctx) {
    const own = await ownMeasurements(ctx);
    return {
      items: own.map(
        ({ id, name, quantity, scale }): DeclaredMetric =>
          scale
            ? {
                id: metricIdOf(id),
                name: { text: name },
                scale: { min: scale.min, max: scale.max },
                values: METRIC_VALUES,
              }
            : {
                id: metricIdOf(id),
                name: { text: name },
                dimension: quantity.dimension,
                canonicalUnit: quantity.canonicalUnit,
                precision: quantity.precision,
                limits: quantity.limits,
                kind: MetricKind.Level,
                values: METRIC_VALUES,
              },
      ),
    };
  },
});
