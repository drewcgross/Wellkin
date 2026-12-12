import { sql } from "drizzle-orm";
import {
  doublePrecision,
  index,
  integer,
  pgSchema,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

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

/**
 * One table for every measure's readings (spec #21 "Reading table"). `value` is in the measure's
 * canonical unit and never quantised; `entered_*` keep what the user typed, for provenance and
 * exact round-trip display. History is kept by core's trigger (`reading_history`).
 */
export const reading = biometricsSchema.table(
  "reading",
  {
    id: uuid("id").primaryKey(),
    // A FK to core's user, for integrity only, is added in the migration: core's tables are not
    // part of this module's schema.
    userId: uuid("user_id").notNull(),
    measureId: text("measure_id")
      .notNull()
      .references(() => measure.id),
    value: doublePrecision("value").notNull(),
    enteredValue: doublePrecision("entered_value").notNull(),
    enteredUnit: text("entered_unit").notNull(),
    takenAt: timestamp("taken_at", { withTimezone: true }).notNull(),
    note: text("note"),
    version: integer("version").notNull().default(1),
    // Written from the injected clock, never a database default, so tests stay deterministic.
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (table) => [
    // Serves listReadings (newest first, id tiebreak) and "latest" (limit 1) per measure.
    index("reading_user_measure_taken_idx")
      .on(table.userId, table.measureId, table.takenAt.desc(), table.id.desc())
      .where(sql`${table.deletedAt} IS NULL`),
  ],
);
