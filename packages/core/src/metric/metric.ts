import { z } from "zod";
import { CapabilityError, ErrorCode } from "../capability/result.ts";
import { Dimension, UNITS_BY_DIMENSION, type Unit } from "../units/dimension.ts";

// Metrics (spec #21 "Wellness module contract"): the generic projection through which one
// module's numeric series is readable by others (Goals, charts, a future agent). Consumers find
// metrics only through `core.metrics.list` and read values only through the declared capability.

/** What a metric's values mean, from which core derives the aggregations that apply. */
export const MetricKind = {
  /** A state at an instant (weight): never summed. */
  Level: "level",
  /** An amount accrued at an instant (steps): summed over a period. */
  Quantity: "quantity",
} as const;
export type MetricKind = (typeof MetricKind)[keyof typeof MetricKind];

/**
 * A metric's display name: a key of the module's messages, resolved server-side, or the user's
 * own text (a custom measure's name), shown as typed and never translated.
 */
export type MetricName = string | { text: string };

/** A metric a module offers whose values are quantities of one dimension (weight). */
export interface MetricDeclaration {
  /** `modules.<module id>.<name>`; stable once published. */
  id: string;
  name: MetricName;
  dimension: Dimension;
  /** Every value is in this unit. */
  canonicalUnit: Unit;
  /** Display step per unit the metric is shown in; never applied to values. */
  precision: Readonly<Partial<Record<Unit, number>>>;
  /**
   * The plausible range of a value, in the canonical unit, when the metric has one. Consumers
   * check values they set against the metric (a goal's target) with it.
   */
  limits?: { min: number; max: number } | undefined;
  kind: MetricKind;
  /** Id of the module's capability that answers `metricValuesInput` with `metricValuesOutput`. */
  values: string;
}

/**
 * A metric a module offers whose values are whole numbers from `min` to `max` inclusive (pain,
 * 0–10). Its values are states, so it is always a `level`; its unit is `scaleUnit(scale)`.
 */
export interface ScaleMetricDeclaration {
  /** `modules.<module id>.<name>`; stable once published. */
  id: string;
  name: MetricName;
  scale: ScaleBounds;
  /** Id of the module's capability that answers `metricValuesInput` with `metricValuesOutput`. */
  values: string;
}

export interface ScaleBounds {
  min: number;
  max: number;
}

/** Any metric a module declares, statically in its manifest or per user. */
export type DeclaredMetric = MetricDeclaration | ScaleMetricDeclaration;

/**
 * The unit of a scale metric's values. It names the bounds, so a scale whose bounds change is a
 * different unit, and a consumer holding a value in the old one (a goal's target) sees it no
 * longer matches.
 */
export function scaleUnit({ min, max }: ScaleBounds): string {
  return `scale:${min}-${max}`;
}

const units = Object.values(UNITS_BY_DIMENSION).flat();
const metricName = z.union([z.string(), z.strictObject({ text: z.string() })]);
const metricId = z.string().meta({ description: "`modules.<module id>.<name>`." });
const valuesId = z
  .string()
  .meta({ description: "Id of the module's capability that returns the metric's values." });

const metricDeclaration = z.union([
  z.strictObject({
    id: metricId,
    name: metricName,
    dimension: z.enum(Object.values(Dimension)),
    canonicalUnit: z.enum(units),
    precision: z.partialRecord(z.enum(units), z.number()),
    limits: z.strictObject({ min: z.number(), max: z.number() }).optional(),
    kind: z.enum(Object.values(MetricKind)),
    values: valuesId,
  }),
  z.strictObject({
    id: metricId,
    name: metricName,
    scale: z.strictObject({ min: z.number().int(), max: z.number().int() }),
    values: valuesId,
  }),
]);

/** Input of a module's user-metrics capability (`ServerModule.userMetrics`). */
export const userMetricsInput = z.strictObject({});

/** Output of a module's user-metrics capability: the metrics it offers the calling user. */
export const userMetricsOutput = z.object({
  items: z.array(metricDeclaration).meta({
    description:
      "Each metric's name is a message key or `{ text }`, the user's own; a scale metric has `scale` bounds instead of a dimension.",
  }),
});

/** The most points one metric-values call returns; a wider window fails instead of paging. */
export const METRIC_VALUES_CAP = 5_000;

/** The `rule` of the `rule_violation` a metric-values call fails with above the cap. */
export const TOO_MANY_POINTS = "too_many_points";

/** Input of every metric-values capability. */
export const metricValuesInput = z.strictObject({
  metricId: z.string().meta({ description: "The metric id, e.g. `modules.biometrics.weight`." }),
  from: z.iso
    .datetime()
    .optional()
    .meta({ description: "Only values at or after this ISO UTC instant; omit for all." }),
  to: z.iso
    .datetime()
    .optional()
    .meta({ description: "Only values before this ISO UTC instant; omit for all." }),
  last: z.number().int().positive().max(METRIC_VALUES_CAP).optional().meta({
    description:
      "Only the newest `last` values in the window, still oldest first; `last: 1` gives the latest value.",
  }),
});
export type MetricValuesInput = z.infer<typeof metricValuesInput>;

/** Output of every metric-values capability: raw points, oldest first, no aggregation. */
export const metricValuesOutput = z.array(
  z.object({
    takenAt: z.string().meta({ description: "ISO UTC instant." }),
    value: z
      .object({ value: z.number(), unit: z.string() })
      .meta({ description: "In the metric's canonical unit, never rounded." }),
  }),
);
export type MetricValuesOutput = z.infer<typeof metricValuesOutput>;

/**
 * Throws the fixed failure for a window holding more than `METRIC_VALUES_CAP` points. Handlers
 * fetch one row over the cap and pass the count here.
 */
export function assertWithinMetricCap(count: number): void {
  if (count > METRIC_VALUES_CAP) {
    throw new CapabilityError(
      ErrorCode.RuleViolation,
      `More than ${METRIC_VALUES_CAP} points in the window; narrow it`,
      { violations: [{ field: "from", rule: TOO_MANY_POINTS }] },
    );
  }
}
