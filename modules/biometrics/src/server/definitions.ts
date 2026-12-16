import {
  convertible,
  convertQuantity,
  dimensionOf,
  isUnit,
  type Quantity,
  scaleUnit,
  type ValueUnit,
} from "@wellkin/core";
import type { CapabilityContext } from "@wellkin/core/server";
import { and, eq, inArray, isNull } from "drizzle-orm";
import { type AnyCatalogueQuantity, type CatalogueScale, isScale } from "../catalogue.ts";
import type { ValueLimits } from "./rules.ts";
import { measurementDefinition, ValueType } from "./schema.ts";

export type DefinitionRow = typeof measurementDefinition.$inferSelect;

/** What a standard measurement's stored definition is made from: its canonical unit or its scale. */
export type CatalogueAssessment =
  | Pick<AnyCatalogueQuantity, "id" | "canonicalUnit">
  | Pick<CatalogueScale<string>, "id" | "scale">;

/**
 * The value type fields of a standard measurement's one definition. A standard scale's end labels are
 * translated text, so they stay in the catalogue, not the definition.
 */
export function catalogueDefinition(entry: CatalogueAssessment) {
  return isScale(entry)
    ? {
        valueType: ValueType.Scale,
        canonicalUnit: null,
        scaleMin: entry.scale.min,
        scaleMax: entry.scale.max,
      }
    : {
        valueType: ValueType.Quantity,
        canonicalUnit: entry.canonicalUnit,
        scaleMin: null,
        scaleMax: null,
      };
}

/**
 * The unit a definition's values are stored and reported in: a quantity's canonical unit, or
 * `scale:<min>-<max>` for a bounded scale, so values under different bounds never compare equal.
 */
export function unitOf(definition: DefinitionRow): ValueUnit {
  switch (definition.valueType) {
    case ValueType.Quantity:
      if (definition.canonicalUnit === null || !isUnit(definition.canonicalUnit)) break;
      return definition.canonicalUnit;
    case ValueType.Scale:
      if (definition.scaleMin === null || definition.scaleMax === null) break;
      return scaleUnit({ min: definition.scaleMin, max: definition.scaleMax });
  }
  throw new Error(`Measurement definition ${definition.id} breaks its value type check`);
}

/**
 * The rule a value stored under `definition` keeps: a scale's own bounds, whole numbers, so a
 * reading is always checked against the scale it was assessed on; a quantity's measurement's limits,
 * `measurementRule`.
 */
export function definitionRule(
  definition: DefinitionRow,
  measurementRule: ValueLimits,
): ValueLimits {
  if (definition.valueType === ValueType.Scale && definition.scaleMin !== null) {
    if (definition.scaleMax === null) throw new Error(`Definition ${definition.id} has no maximum`);
    return { limits: { min: definition.scaleMin, max: definition.scaleMax }, whole: true };
  }
  return measurementRule;
}

/**
 * `entered` in `definition`'s unit, or the invalid_input issue at `path` when it is in a unit the
 * definition's values cannot be entered in: another dimension's, or another scale's.
 */
export function storedValue(
  definition: DefinitionRow,
  entered: Quantity,
  path: (string | number)[],
): { value: number } | { issue: { code: "custom"; path: (string | number)[]; message: string } } {
  const unit = unitOf(definition);
  if (convertible(entered.unit, unit)) return { value: convertQuantity(entered, unit).value };
  const dimension = dimensionOf(unit);
  const message = dimension ? `Not a unit of ${dimension}` : `Not the scale's unit, ${unit}`;
  return { issue: { code: "custom", path: [...path, "unit"], message } };
}

/** Each of `measurementIds`' current definition, by measurement id. */
export async function currentDefinitions(
  ctx: CapabilityContext,
  measurementIds: readonly string[],
): Promise<Map<string, DefinitionRow>> {
  if (measurementIds.length === 0) return new Map();
  const rows = await ctx.db
    .select()
    .from(measurementDefinition)
    .where(
      and(
        inArray(measurementDefinition.measurementId, [...measurementIds]),
        eq(measurementDefinition.current, true),
        isNull(measurementDefinition.deletedAt),
      ),
    );
  return new Map(rows.map((row) => [row.measurementId, row]));
}
