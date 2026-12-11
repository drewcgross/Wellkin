import { z } from "zod";
import { defineCapability } from "../capability/capability.ts";
import type { ServerModule } from "../module/server-module.ts";
import { createTextRenderer } from "../text/translator.ts";
import { Dimension } from "../units/dimension.ts";
import { MetricKind } from "./metric.ts";

const metricOutput = z.object({
  id: z.string().meta({ description: "The metric id, e.g. `modules.biometrics.weight`." }),
  name: z.string().meta({ description: "Display name in the user's language." }),
  dimension: z.enum(Object.values(Dimension)),
  canonicalUnit: z.string().meta({ description: "The unit every value is in." }),
  precision: z
    .record(z.string(), z.number())
    .meta({ description: "Display step per unit the metric can be shown in." }),
  kind: z.enum(Object.values(MetricKind)).meta({
    description: "`level`: a state at an instant (never summed); `quantity`: summed over time.",
  }),
  values: z
    .string()
    .meta({ description: "Id of the capability that returns the metric's values." }),
});

/** `core.metrics.list` over the registered modules: the only way consumers find metrics. */
export function listMetrics(modules: readonly ServerModule[]) {
  const render = createTextRenderer({
    bundled: Object.assign({}, ...modules.map(({ messages }) => messages)),
  });
  const metrics = modules.flatMap((module) => module.metrics ?? []);

  return defineCapability({
    id: "core.metrics.list",
    kind: "query",
    description:
      "List every metric the user's wellness modules offer: a numeric series (e.g. weight) with its display name, dimension, canonical unit, display precision, kind, and the id of the capability that returns its values (`{metricId, from, to}` → `[{takenAt, value}]`).",
    input: z.strictObject({}),
    output: z.object({ items: z.array(metricOutput) }),
    async handler() {
      return {
        items: metrics.map((metric) => ({
          id: metric.id,
          name: render({ key: metric.name }),
          dimension: metric.dimension,
          canonicalUnit: metric.canonicalUnit,
          precision: metric.precision,
          kind: metric.kind,
          values: metric.values,
        })),
      };
    },
  });
}
