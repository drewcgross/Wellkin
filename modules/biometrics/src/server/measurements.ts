import { CapabilityError, dimensionOf, ErrorCode, isUnit, type ValueUnit } from "@wellkin/core";
import type { CapabilityContext } from "@wellkin/core/server";
import { and, asc, eq, inArray, isNull, sql } from "drizzle-orm";
import { catalogueUnit, type ConfiguredMeasurement, MeasurementOrigin } from "../catalogue.ts";
import {
  type CustomAssessment,
  type CustomMeasurement,
  customUnit,
  NO_READINGS,
  type ReadingPresence,
} from "../custom-measurement.ts";
import { customQuantity, isCustomDimension } from "../custom-quantity.ts";
import type { DefinitionRow } from "./definitions.ts";
import { customValueRule, type ValueLimits, valueRuleOf } from "./rules.ts";
import { measurement, measurementDefinition, reading, ValueType } from "./schema.ts";

// Which measurements a user can use (ADR 0007): the standard catalogue plus their own custom
// measurements. Every capability that takes a measurement resolves it here, so another user's custom
// measurement is never found: it is answered exactly like a measurement that does not exist.

/** A measurement the user can record, read or chart, with what its values are checked against. */
export type UsableMeasurement =
  | {
      origin: typeof MeasurementOrigin.Standard;
      id: string;
      /** What its values are stored and reported in. */
      unit: ValueUnit;
      /** What its values are checked against, unless their definition says otherwise. */
      rule: ValueLimits;
      entry: ConfiguredMeasurement;
    }
  | {
      origin: typeof MeasurementOrigin.Custom;
      id: string;
      unit: ValueUnit;
      rule: ValueLimits;
      custom: CustomMeasurement;
    };

export type MeasurementRow = typeof measurement.$inferSelect;

/** The user's usable measurements among `ids` (all of them when omitted), catalogue order first. */
export async function usableMeasurements(
  ctx: CapabilityContext<"user">,
  catalogue: readonly ConfiguredMeasurement[],
  ids?: readonly string[],
): Promise<Map<string, UsableMeasurement>> {
  const wanted = ids === undefined ? undefined : new Set(ids);
  const standard = catalogue
    .filter(({ id }) => wanted === undefined || wanted.has(id))
    .map(
      (entry): UsableMeasurement => ({
        origin: MeasurementOrigin.Standard,
        id: entry.id,
        unit: catalogueUnit(entry),
        rule: valueRuleOf(entry),
        entry,
      }),
    );
  const custom = (await ownMeasurements(ctx, ids)).map(
    (own): UsableMeasurement => ({
      origin: MeasurementOrigin.Custom,
      id: own.id,
      unit: customUnit(own),
      rule: customValueRule(own),
      custom: own,
    }),
  );
  return new Map([...standard, ...custom].map((usable) => [usable.id, usable]));
}

/** The user's usable measurement `id`, or invalid_input on the input field `path` names. */
export async function usableMeasurement(
  ctx: CapabilityContext<"user">,
  catalogue: readonly ConfiguredMeasurement[],
  id: string,
  path: readonly (string | number)[],
): Promise<UsableMeasurement> {
  const found = (await usableMeasurements(ctx, catalogue, [id])).get(id);
  if (!found) throw noSuchMeasurement([path]);
  return found;
}

/** The invalid_input for input fields naming measurements the user has no access to. */
export function noSuchMeasurement(
  paths: readonly (readonly (string | number)[])[],
): CapabilityError {
  return new CapabilityError(ErrorCode.InvalidInput, "Input failed validation", {
    issues: paths.map((path) => ({ code: "custom", path, message: "No such measurement" })),
  });
}

/**
 * The user's custom measurements among `ids` (all of them when omitted, at most
 * `MAX_CUSTOM_MEASUREMENTS`), oldest first, each as its current definition assesses it.
 */
export async function ownMeasurements(
  ctx: CapabilityContext<"user">,
  ids?: readonly string[],
): Promise<CustomMeasurement[]> {
  if (ids?.length === 0) return [];
  const rows = await ctx.db
    .select({ measurement, definition: measurementDefinition })
    .from(measurement)
    .innerJoin(
      measurementDefinition,
      and(
        eq(measurementDefinition.measurementId, measurement.id),
        eq(measurementDefinition.current, true),
        isNull(measurementDefinition.deletedAt),
      ),
    )
    .where(
      and(
        eq(measurement.ownerId, ctx.userId),
        ids === undefined ? undefined : inArray(measurement.id, [...ids]),
      ),
    )
    .orderBy(asc(measurement.createdAt), asc(measurement.id));
  return rows.map(({ measurement: row, definition }) => customMeasurementFrom(row, definition));
}

/** How `definition`, a custom measurement's, assesses its readings. */
function assessmentOf(definition: DefinitionRow): CustomAssessment {
  const { canonicalUnit: unit, scaleMin: min, scaleMax: max } = definition;
  switch (definition.valueType) {
    case ValueType.Quantity: {
      const dimension = unit !== null && isUnit(unit) ? dimensionOf(unit) : undefined;
      if (dimension === undefined || !isCustomDimension(dimension)) break;
      return { quantity: customQuantity(dimension), scale: null };
    }
    case ValueType.Scale:
      if (min === null || max === null) break;
      return {
        quantity: null,
        scale: { min, max, lowLabel: definition.lowLabel, highLabel: definition.highLabel },
      };
  }
  throw new Error(`Measurement definition ${definition.id} breaks its value type check`);
}

/** The custom measurement `row` is, assessed as `definition`, its current one. */
export function customMeasurementFrom(
  row: MeasurementRow,
  definition: DefinitionRow,
): CustomMeasurement {
  if (row.name === null || row.description === null) {
    throw new Error(`Measurement ${row.id} breaks its origin check`);
  }
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    version: row.version,
    definition: definition.id,
    ...assessmentOf(definition),
  };
}

/**
 * Whether the user has live readings of each of `measurementIds` (every measurement when omitted):
 * any at all, and any under a definition that is no longer current. Measurements without are absent.
 */
export async function readingPresence(
  ctx: CapabilityContext<"user">,
  measurementIds?: readonly string[],
): Promise<Map<string, ReadingPresence>> {
  if (measurementIds?.length === 0) return new Map();
  // At most one row per measurement the user can see.
  const rows = await ctx.db
    .select({
      measurementId: reading.measurementId,
      hasEarlierReadings: sql<boolean>`bool_or(NOT ${measurementDefinition.current})`,
    })
    .from(reading)
    .innerJoin(measurementDefinition, eq(measurementDefinition.id, reading.definitionId))
    .where(
      and(
        eq(reading.userId, ctx.userId),
        isNull(reading.deletedAt),
        measurementIds === undefined
          ? undefined
          : inArray(reading.measurementId, [...measurementIds]),
      ),
    )
    .groupBy(reading.measurementId);
  return new Map(
    rows.map(({ measurementId, hasEarlierReadings }) => [
      measurementId,
      { hasReadings: true, hasEarlierReadings },
    ]),
  );
}

/** Whether the user has live readings of `measurementId`, any and under an earlier definition. */
export async function presenceOf(
  ctx: CapabilityContext<"user">,
  measurementId: string,
): Promise<ReadingPresence> {
  return (await readingPresence(ctx, [measurementId])).get(measurementId) ?? NO_READINGS;
}
