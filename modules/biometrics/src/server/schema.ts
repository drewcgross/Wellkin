import { pgSchema, text } from "drizzle-orm/pg-core";

/** The only schema the module owns (spec #21 "Wellness module contract"). */
export const biometricsSchema = pgSchema("mod_biometrics");

/**
 * The measure lookup table: id + canonical unit only, synced from the code-defined catalogue on
 * every migrate. Rows are never deleted, so readings of a retired measure keep their reference.
 */
export const measure = biometricsSchema.table("measure", {
  id: text("id").primaryKey(),
  canonicalUnit: text("canonical_unit").notNull(),
});
