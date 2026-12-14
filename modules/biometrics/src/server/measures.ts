import { CapabilityError, dimensionOf, ErrorCode, isUnit, type ValueUnit } from "@wellkin/core";
import type { CapabilityContext } from "@wellkin/core/server";
import { and, asc, eq, inArray, isNull, sql } from "drizzle-orm";
import { catalogueUnit, type ConfiguredMeasure, MeasureOrigin } from "../catalogue.ts";
import {
  type CustomAssessment,
  type CustomMeasure,
  customUnit,
  NO_READINGS,
  type ReadingPresence,
} from "../custom-measure.ts";
import { customQuantity, isCustomDimension } from "../custom-quantity.ts";
import type { DefinitionRow } from "./definitions.ts";
import { customValueRule, type ValueLimits, valueRuleOf } from "./rules.ts";
import { measure, measureDefinition, reading, ValueType } from "./schema.ts";

// Which measures a caller can use (ADR 0007): the standard catalogue plus their own custom
// measures. Every capability that takes a measure resolves it here, so another user's custom
// measure is never found: it is answered exactly like a measure that does not exist.

/** A measure the caller can record, read or chart, with what its values are checked against. */
export type UsableMeasure =
  | {
      origin: typeof MeasureOrigin.Standard;
      id: string;
      /** What its values are stored and reported in. */
      unit: ValueUnit;
      /** What its values are checked against, unless their definition says otherwise. */
      rule: ValueLimits;
      entry: ConfiguredMeasure;
    }
  | {
      origin: typeof MeasureOrigin.Custom;
      id: string;
      unit: ValueUnit;
      rule: ValueLimits;
      custom: CustomMeasure;
    };

export type MeasureRow = typeof measure.$inferSelect;

/** The caller's usable measures among `ids` (all of them when omitted), catalogue order first. */
export async function usableMeasures(
  ctx: CapabilityContext<"user">,
  catalogue: readonly ConfiguredMeasure[],
  ids?: readonly string[],
): Promise<Map<string, UsableMeasure>> {
  const wanted = ids === undefined ? undefined : new Set(ids);
  const standard = catalogue
    .filter(({ id }) => wanted === undefined || wanted.has(id))
    .map(
      (entry): UsableMeasure => ({
        origin: MeasureOrigin.Standard,
        id: entry.id,
        unit: catalogueUnit(entry),
        rule: valueRuleOf(entry),
        entry,
      }),
    );
  const custom = (await ownMeasures(ctx, ids)).map(
    (own): UsableMeasure => ({
      origin: MeasureOrigin.Custom,
      id: own.id,
      unit: customUnit(own),
      rule: customValueRule(own),
      custom: own,
    }),
  );
  return new Map([...standard, ...custom].map((usable) => [usable.id, usable]));
}

/** The caller's usable measure `id`, or invalid_input on the input field `path` names. */
export async function usableMeasure(
  ctx: CapabilityContext<"user">,
  catalogue: readonly ConfiguredMeasure[],
  id: string,
  path: readonly (string | number)[],
): Promise<UsableMeasure> {
  const found = (await usableMeasures(ctx, catalogue, [id])).get(id);
  if (!found) throw noSuchMeasure([path]);
  return found;
}

/** The invalid_input for input fields naming measures the caller has no access to. */
export function noSuchMeasure(paths: readonly (readonly (string | number)[])[]): CapabilityError {
  return new CapabilityError(ErrorCode.InvalidInput, "Input failed validation", {
    issues: paths.map((path) => ({ code: "custom", path, message: "No such measure" })),
  });
}

/** A user makes at most this many custom measures, so reading all of theirs needs no paging. */
export const MAX_CUSTOM_MEASURES = 100;

/**
 * The user's custom measures among `ids` (all of them when omitted, at most
 * `MAX_CUSTOM_MEASURES`), oldest first, each as its current definition assesses it.
 */
export async function ownMeasures(
  ctx: CapabilityContext<"user">,
  ids?: readonly string[],
): Promise<CustomMeasure[]> {
  if (ids?.length === 0) return [];
  const rows = await ctx.db
    .select({ measure, definition: measureDefinition })
    .from(measure)
    .innerJoin(
      measureDefinition,
      and(
        eq(measureDefinition.measureId, measure.id),
        eq(measureDefinition.current, true),
        isNull(measureDefinition.deletedAt),
      ),
    )
    .where(
      and(
        eq(measure.ownerId, ctx.userId),
        ids === undefined ? undefined : inArray(measure.id, [...ids]),
      ),
    )
    .orderBy(asc(measure.createdAt), asc(measure.id));
  return rows.map(({ measure: row, definition }) => customMeasureFrom(row, definition));
}

/** How `definition`, a custom measure's, assesses its readings. */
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
  throw new Error(`Measure definition ${definition.id} breaks its value type check`);
}

/** The custom measure `row` is, assessed as `definition`, its current one. */
export function customMeasureFrom(row: MeasureRow, definition: DefinitionRow): CustomMeasure {
  if (row.name === null || row.description === null) {
    throw new Error(`Measure ${row.id} breaks its origin check`);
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
 * Whether the caller has live readings of each of `measureIds` (every measure when omitted):
 * any at all, and any under a definition that is no longer current. Measures without are absent.
 */
export async function readingPresence(
  ctx: CapabilityContext<"user">,
  measureIds?: readonly string[],
): Promise<Map<string, ReadingPresence>> {
  if (measureIds?.length === 0) return new Map();
  // At most one row per measure the user can see.
  const rows = await ctx.db
    .select({
      measureId: reading.measureId,
      hasEarlierReadings: sql<boolean>`bool_or(NOT ${measureDefinition.current})`,
    })
    .from(reading)
    .innerJoin(measureDefinition, eq(measureDefinition.id, reading.definitionId))
    .where(
      and(
        eq(reading.userId, ctx.userId),
        isNull(reading.deletedAt),
        measureIds === undefined ? undefined : inArray(reading.measureId, [...measureIds]),
      ),
    )
    .groupBy(reading.measureId);
  return new Map(
    rows.map(({ measureId, hasEarlierReadings }) => [
      measureId,
      { hasReadings: true, hasEarlierReadings },
    ]),
  );
}

/** Whether the caller has live readings of `measureId`, any and under an earlier definition. */
export async function presenceOf(
  ctx: CapabilityContext<"user">,
  measureId: string,
): Promise<ReadingPresence> {
  return (await readingPresence(ctx, [measureId])).get(measureId) ?? NO_READINGS;
}
