import type { CapabilityContext } from "@wellkin/core/server";
import { and, eq, inArray, isNull } from "drizzle-orm";
import { measureDefinition, ValueType } from "./schema.ts";

export type DefinitionRow = typeof measureDefinition.$inferSelect;

/**
 * The unit a definition's values are stored and reported in: a quantity's canonical unit, or
 * `scale:<min>-<max>` for a bounded scale, so values under different bounds never compare equal.
 */
export function unitOf(definition: DefinitionRow): string {
  switch (definition.valueType) {
    case ValueType.Quantity:
      if (definition.canonicalUnit === null) break;
      return definition.canonicalUnit;
    case ValueType.Scale:
      if (definition.scaleMin === null || definition.scaleMax === null) break;
      return `scale:${definition.scaleMin}-${definition.scaleMax}`;
  }
  throw new Error(`Measure definition ${definition.id} breaks its value type check`);
}

/** Each of `measureIds`' current definition, by measure id. */
export async function currentDefinitions(
  ctx: CapabilityContext,
  measureIds: readonly string[],
): Promise<Map<string, DefinitionRow>> {
  if (measureIds.length === 0) return new Map();
  const rows = await ctx.db
    .select()
    .from(measureDefinition)
    .where(
      and(
        inArray(measureDefinition.measureId, [...measureIds]),
        eq(measureDefinition.current, true),
        isNull(measureDefinition.deletedAt),
      ),
    );
  return new Map(rows.map((row) => [row.measureId, row]));
}
