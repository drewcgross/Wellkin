import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  doublePrecision,
  foreignKey,
  index,
  integer,
  pgSchema,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import type { ProvidedCheckIn } from "../provided-check-ins.ts";

/** The only schema the module owns (spec #21 "Wellness module contract"). */
export const biometricsSchema = pgSchema("mod_biometrics");

/**
 * The measurement table (ADR 0007). A standard measurement has no owner and a kebab-case id, and is synced
 * from the code catalogue on every migrate; its name and description are UI text in code. A custom
 * measurement has the user as its owner, a UUID id, and the user's own name and description. Rows are
 * never deleted, so readings of a retired measurement keep their reference. How a measurement is assessed
 * lives in its definitions, not here. Custom measurements' history is kept by core's trigger.
 */
export const measurement = biometricsSchema.table(
  "measurement",
  {
    id: text("id").primaryKey(),
    // A FK to core's user, for integrity only, is added in the migration.
    ownerId: uuid("owner_id"),
    name: text("name"),
    description: text("description"),
    version: integer("version").notNull().default(1),
    createdAt: timestamp("created_at", { withTimezone: true }),
    updatedAt: timestamp("updated_at", { withTimezone: true }),
  },
  (table) => [
    // Serves "the user's custom measurements".
    index("measurement_owner_idx").on(table.ownerId).where(sql`${table.ownerId} IS NOT NULL`),
    check(
      "measurement_origin_check",
      sql`(${table.ownerId} IS NULL AND ${table.name} IS NULL AND ${table.description} IS NULL AND ${table.createdAt} IS NULL AND ${table.updatedAt} IS NULL) OR (${table.ownerId} IS NOT NULL AND ${table.name} IS NOT NULL AND ${table.description} IS NOT NULL AND ${table.createdAt} IS NOT NULL AND ${table.updatedAt} IS NOT NULL)`,
    ),
  ],
);

/** A definition's value type: what its readings' values mean. */
export const ValueType = { Quantity: "quantity", Scale: "scale" } as const;
export type ValueType = (typeof ValueType)[keyof typeof ValueType];

/**
 * A measurement definition (glossary): how a measurement's readings are assessed. A quantity has a
 * canonical unit; a bounded scale has whole-number bounds and optional end labels. Exactly one
 * live definition per measurement is current; readings keep the definition they were assessed under,
 * so a new definition never reinterprets them. History is kept by core's trigger.
 */
export const measurementDefinition = biometricsSchema.table(
  "measurement_definition",
  {
    id: uuid("id").primaryKey(),
    measurementId: text("measurement_id")
      .notNull()
      .references(() => measurement.id),
    valueType: text("value_type").$type<ValueType>().notNull(),
    canonicalUnit: text("canonical_unit"),
    scaleMin: integer("scale_min"),
    scaleMax: integer("scale_max"),
    lowLabel: text("low_label"),
    highLabel: text("high_label"),
    current: boolean("current").notNull(),
    version: integer("version").notNull().default(1),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (table) => [
    // The target of a reading's (definition, measurement) FK, so a reading's measurement is its definition's.
    unique("measurement_definition_id_measurement_unique").on(table.id, table.measurementId),
    uniqueIndex("measurement_definition_current_idx")
      .on(table.measurementId)
      .where(sql`${table.current} AND ${table.deletedAt} IS NULL`),
    check(
      "measurement_definition_value_type_check",
      sql`(${table.valueType} = 'quantity' AND ${table.canonicalUnit} IS NOT NULL AND ${table.scaleMin} IS NULL AND ${table.scaleMax} IS NULL AND ${table.lowLabel} IS NULL AND ${table.highLabel} IS NULL) OR (${table.valueType} = 'scale' AND ${table.canonicalUnit} IS NULL AND ${table.scaleMin} < ${table.scaleMax})`,
    ),
  ],
);

/**
 * A recording (glossary): one occasion on which a user records readings together. It owns when they
 * were collected and the optional note. History is kept by core's trigger (`recording_history`).
 */
export const recording = biometricsSchema.table(
  "recording",
  {
    id: uuid("id").primaryKey(),
    // A FK to core's user, for integrity only, is added in the migration: core's tables are not
    // part of this module's schema.
    userId: uuid("user_id").notNull(),
    takenAt: timestamp("taken_at", { withTimezone: true }).notNull(),
    note: text("note"),
    version: integer("version").notNull().default(1),
    // Written from the injected clock, never a database default, so tests stay deterministic.
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (table) => [
    // The target of a reading's (recording, user) FK, so a reading is its recording's user's.
    unique("recording_id_user_unique").on(table.id, table.userId),
    // Serves "newest recordings first" (id tiebreak).
    index("recording_user_taken_idx")
      .on(table.userId, table.takenAt.desc(), table.id.desc())
      .where(sql`${table.deletedAt} IS NULL`),
  ],
);

/**
 * One table for every measurement's readings (spec #21 "Reading table"). `value` is in the definition's
 * canonical unit and never quantised; `entered_*` keep what the user typed, for provenance and
 * exact round-trip display. When and why it was taken are its recording's. History is kept by
 * core's trigger (`reading_history`).
 */
export const reading = biometricsSchema.table(
  "reading",
  {
    id: uuid("id").primaryKey(),
    userId: uuid("user_id").notNull(),
    recordingId: uuid("recording_id").notNull(),
    measurementId: text("measurement_id").notNull(),
    definitionId: uuid("definition_id").notNull(),
    value: doublePrecision("value").notNull(),
    enteredValue: doublePrecision("entered_value").notNull(),
    enteredUnit: text("entered_unit").notNull(),
    version: integer("version").notNull().default(1),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (table) => [
    foreignKey({
      name: "reading_recording_fk",
      columns: [table.recordingId, table.userId],
      foreignColumns: [recording.id, recording.userId],
    }),
    foreignKey({
      name: "reading_definition_fk",
      columns: [table.definitionId, table.measurementId],
      foreignColumns: [measurementDefinition.id, measurementDefinition.measurementId],
    }),
    // Serves a measurement's readings, joined to their recordings for time order.
    index("reading_user_measurement_idx")
      .on(table.userId, table.measurementId)
      .where(sql`${table.deletedAt} IS NULL`),
    index("reading_recording_idx").on(table.recordingId),
  ],
);

/**
 * A check-in (glossary): a named, ordered set of measurements a user records together. A provided
 * check-in is named by `provided` until the user renames it, and described by it while
 * `description` is null (never given): an empty description is the user's choice of none. Its row
 * is kept when deleted, so it is never provided again. Members are measurement ids in the user's order: a check-in only names
 * what to record, and recordings never reference it. History is kept by core's trigger.
 */
export const checkIn = biometricsSchema.table(
  "check_in",
  {
    id: uuid("id").primaryKey(),
    userId: uuid("user_id").notNull(),
    provided: text("provided").$type<ProvidedCheckIn>(),
    name: text("name"),
    description: text("description"),
    members: text("members").array().notNull(),
    position: integer("position").notNull(),
    version: integer("version").notNull().default(1),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (table) => [
    // Deleted rows included: a provided check-in is created at most once per user.
    unique("check_in_user_provided_unique").on(table.userId, table.provided),
    check("check_in_named_check", sql`${table.name} IS NOT NULL OR ${table.provided} IS NOT NULL`),
    index("check_in_user_position_idx")
      .on(table.userId, table.position)
      .where(sql`${table.deletedAt} IS NULL`),
  ],
);

/**
 * A tracking group (glossary): a named, ordered set of measurements the user organises for review.
 * Independent of check-ins: neither's members constrain or change the other's. `members` holds
 * measurement ids with no FK, since a member may be a derived measurement, which has no row. Soft-deleted;
 * history is kept by core's trigger (`tracking_group_history`).
 */
export const trackingGroup = biometricsSchema.table(
  "tracking_group",
  {
    id: uuid("id").primaryKey(),
    userId: uuid("user_id").notNull(),
    name: text("name").notNull(),
    /** Null or empty: it has none. */
    description: text("description"),
    members: text("members").array().notNull(),
    position: integer("position").notNull(),
    version: integer("version").notNull().default(1),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (table) => [
    // Serves "the user's tracking groups in their order".
    index("tracking_group_user_position_idx")
      .on(table.userId, table.position)
      .where(sql`${table.deletedAt} IS NULL`),
  ],
);

/**
 * Where the user's Overview measurement cards come from: one of their tracking groups, or, when
 * `tracking_group_id` is null, the measurements they recorded most recently. One row per user, made
 * the first time they choose. A choice of a since-deleted tracking group reads as null. History is
 * kept by core's trigger (`overview_source_history`).
 */
export const overviewSource = biometricsSchema.table("overview_source", {
  id: uuid("id").primaryKey(),
  // A FK to core's user, for integrity only, is added in the migration.
  userId: uuid("user_id").notNull().unique("overview_source_user_unique"),
  trackingGroupId: uuid("tracking_group_id").references(() => trackingGroup.id),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
});
