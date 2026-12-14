import {
  defineCapability,
  type MetricDeclaration,
  MetricKind,
  userMetricsInput,
  userMetricsOutput,
} from "@wellkin/core/server";
import { metricIdOf } from "../catalogue.ts";
import { ownMeasures } from "./measures.ts";
import { METRIC_VALUES } from "./metric-values.ts";

/**
 * `modules.biometrics.listUserMetrics` (`ServerModule.userMetrics`): each of the caller's custom
 * measures as a `level` metric, named with the user's own text. Core lists them after the
 * standard measures' metrics.
 */
export const listUserMetrics = defineCapability({
  id: "modules.biometrics.listUserMetrics",
  kind: "query",
  description:
    "List the metrics Biometrics offers only the user: one per custom measure they made, oldest first, named with their own text. Values come from `modules.biometrics.metricValues`.",
  input: userMetricsInput,
  output: userMetricsOutput,
  async handler(ctx) {
    const own = await ownMeasures(ctx);
    return {
      items: own.map(
        ({ id, name, quantity }): MetricDeclaration => ({
          id: metricIdOf(id),
          name: { text: name },
          dimension: quantity.dimension,
          canonicalUnit: quantity.canonicalUnit,
          precision: quantity.precision,
          limits: quantity.limits,
          kind: MetricKind.Level,
          values: METRIC_VALUES,
        }),
      ),
    };
  },
});
