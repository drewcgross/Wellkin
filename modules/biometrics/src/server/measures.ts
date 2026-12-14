import { CapabilityError, dimensionOf, ErrorCode, isUnit, type ValueUnit } from "@wellkin/core";
import type { CapabilityContext } from "@wellkin/core/server";
import { and, asc, eq, inArray, isNull } from "drizzle-orm";
import { catalogueUnit, type ConfiguredMeasure, MeasureOrigin } from "../catalogue.ts";
import type { CustomMeasure } from "../custom-measure.ts";
import { type AnyQuantitySpec, customQuantity, isCustomDimension } from "../custom-quantity.ts";
import { type ValueRule, valueRuleOf } from "./rules.ts";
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
      rule: ValueRule;
      entry: ConfiguredMeasure;
    }
  | {
      origin: typeof MeasureOrigin.Custom;
      id: string;
      unit: ValueUnit;
      rule: ValueRule;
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
      unit: own.quantity.canonicalUnit,
      rule: { limits: own.quantity.limits, whole: false },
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

/**
 * The caller's custom measures among `ids` (all of them when omitted), oldest first, each with
 * its current definition's quantity.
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
  return rows.map(({ measure: row, definition }) => {
    const unit = definition.canonicalUnit;
    const dimension = unit !== null && isUnit(unit) ? dimensionOf(unit) : undefined;
    if (
      definition.valueType !== ValueType.Quantity ||
      dimension === undefined ||
      !isCustomDimension(dimension)
    ) {
      throw new Error(`Custom measure ${row.id} has no quantity definition`);
    }
    return customMeasureFrom(row, customQuantity(dimension));
  });
}

export function customMeasureFrom(row: MeasureRow, quantity: AnyQuantitySpec): CustomMeasure {
  if (row.name === null || row.description === null) {
    throw new Error(`Measure ${row.id} breaks its origin check`);
  }
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    version: row.version,
    quantity,
  };
}

/** Whether the caller has a live reading of `measureId`, under any definition. */
export async function hasReadings(
  ctx: CapabilityContext<"user">,
  measureId: string,
): Promise<boolean> {
  const [found] = await ctx.db
    .select({ id: reading.id })
    .from(reading)
    .where(
      and(
        eq(reading.userId, ctx.userId),
        eq(reading.measureId, measureId),
        isNull(reading.deletedAt),
      ),
    )
    .limit(1);
  return found !== undefined;
}
