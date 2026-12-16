import { z } from "zod";
import { defineCapability } from "../capability/capability.ts";
import type { CapabilityContext } from "../capability/capability.ts";
import { metricProblems, type ServerModule } from "../module/server-module.ts";
import {
  type Catalogue,
  createTextRenderer,
  type RenderText,
  type TextSource,
} from "../text/translator.ts";
import { Dimension } from "../units/dimension.ts";
import { type DeclaredMetric, MetricKind, scaleUnit, userMetricsOutput } from "./metric.ts";

const quantity = z.object({ value: z.number(), unit: z.string() });

/** One metric as `core.metrics.list` returns it; consumers parse nested reads with it. */
export const metricOutput = z.object({
  id: z.string().meta({ description: "The metric id, e.g. `modules.biometrics.weight`." }),
  name: z.string().meta({ description: "Display name in the user's language, or the user's own." }),
  dimension: z.enum(Object.values(Dimension)).nullable().meta({
    description:
      "What the values measurement; null for a scale metric, whose values are whole numbers within its limits.",
  }),
  canonicalUnit: z.string().meta({
    description: "The unit every value is in; `scale:<min>-<max>` for a scale metric.",
  }),
  precision: z
    .record(z.string(), z.number())
    .meta({ description: "Display step per unit the metric can be shown in." }),
  limits: z
    .object({ min: quantity, max: quantity })
    .nullable()
    .meta({ description: "The plausible range of a value, if the metric has one." }),
  kind: z.enum(Object.values(MetricKind)).meta({
    description: "`level`: a state at an instant (never summed); `quantity`: summed over time.",
  }),
  values: z
    .string()
    .meta({ description: "Id of the capability that returns the metric's values." }),
});

export type MetricOutput = z.infer<typeof metricOutput>;

/** One metric as the list returns it, its name rendered by `render` unless the user wrote it. */
function project(render: RenderText, metric: DeclaredMetric): MetricOutput {
  const name = typeof metric.name === "string" ? render({ key: metric.name }) : metric.name.text;
  if ("scale" in metric) {
    const unit = scaleUnit(metric.scale);
    return {
      id: metric.id,
      name,
      dimension: null,
      canonicalUnit: unit,
      precision: { [unit]: 1 },
      limits: {
        min: { value: metric.scale.min, unit },
        max: { value: metric.scale.max, unit },
      },
      kind: MetricKind.Level,
      values: metric.values,
    };
  }
  return {
    id: metric.id,
    name,
    dimension: metric.dimension,
    canonicalUnit: metric.canonicalUnit,
    precision: metric.precision,
    limits: metric.limits
      ? {
          min: { value: metric.limits.min, unit: metric.canonicalUnit },
          max: { value: metric.limits.max, unit: metric.canonicalUnit },
        }
      : null,
    kind: metric.kind,
    values: metric.values,
  };
}

/** `core.metrics.list` over the registered modules: the only way consumers find metrics. */
export function listMetrics(modules: readonly ServerModule[]) {
  const bundled: Catalogue = Object.assign({}, ...modules.map(({ messages }) => messages));
  return defineCapability({
    id: "core.metrics.list",
    kind: "query",
    description:
      "List every metric the user's wellness modules offer them: a numeric series (e.g. weight) with its display name (as administrators have published it, if they have), dimension, canonical unit, display precision, plausible range (if any; a scale metric's bounds, its unit `scale:<min>-<max>` and its dimension null), kind, and the id of the capability that returns its values (`{metricId, from, to, last}` → `[{takenAt, value}]`).",
    input: z.strictObject({}),
    output: z.object({ items: z.array(metricOutput) }),
    async handler(ctx) {
      const live = await liveWordingOf(ctx);
      const render = createTextRenderer(
        live
          ? {
              bundled,
              overrides: [live],
              // The name falls back to its default; the operator learns which key to fix.
              warn: (fallback) => ctx.logger.warn({ ...fallback }, "text.fallback"),
            }
          : { bundled },
      );
      const items: MetricOutput[] = [];
      // One nested read per module that declares metrics per user; modules are few and fixed.
      for (const module of modules) {
        items.push(...(module.metrics ?? []).map((metric) => project(render, metric)));
        if (module.userMetrics) {
          const userMetrics = await userMetricsOf(ctx, module, module.userMetrics);
          items.push(...userMetrics.map((metric) => project(render, metric)));
        }
      }
      return { items };
    },
  });
}

const LIVE_CUSTOMIZATIONS = "system.content.liveCustomizations";
const liveCustomizationsOutput = z.object({
  items: z.array(z.object({ key: z.string(), wording: z.string() })),
});

/**
 * The wording administrators have published, as web applies it (ADR 0010), read through the
 * content module's capability. None while that module is dark: names render from the bundled
 * catalogue. Invalid wording is the resolver's to skip; the handler logs each it skips.
 */
async function liveWordingOf(ctx: CapabilityContext<"user">): Promise<TextSource | null> {
  const result = await ctx.invoke(LIVE_CUSTOMIZATIONS, {});
  if (!result.ok) return null;
  const { items } = liveCustomizationsOutput.parse(result.value);
  return {
    id: LIVE_CUSTOMIZATIONS,
    messages: Object.fromEntries(items.map(({ key, wording }) => [key, wording])),
  };
}

/**
 * The metrics `module` offers the calling user, read through its user-metrics capability. Any
 * failure, or a metric that breaks the module contract, is a defect in the module.
 */
async function userMetricsOf(
  ctx: CapabilityContext<"user">,
  module: ServerModule,
  capabilityId: string,
): Promise<DeclaredMetric[]> {
  const result = await ctx.invoke(capabilityId, {});
  if (!result.ok) throw new Error(`${capabilityId} failed with ${result.error.code}`);
  const metrics = userMetricsOutput.parse(result.value).items;
  const problems = metrics.flatMap((metric) => metricProblems(module, metric));
  if (problems.length > 0) {
    throw new Error(`Module ${module.id} breaks the module contract: ${problems.join("; ")}`);
  }
  return metrics;
}
