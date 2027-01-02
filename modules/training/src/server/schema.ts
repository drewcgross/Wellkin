import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  customType,
  index,
  integer,
  jsonb,
  pgSchema,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import type { RoutineLevel, RoutineStep } from "../routine/routine-document.ts";
import type {
  DistanceScale,
  Laterality,
  LoadBasis,
  RequirementKind,
} from "../vocabulary/exercise-terms.ts";

/** The only schema the module owns (spec #21 "Wellness module contract"). */
export const trainingSchema = pgSchema("mod_training");

// Timestamps are written from the injected clock (or, on migrate, the database's now()), never a
// column default, so tests stay deterministic.
const lifecycle = {
  version: integer("version").notNull().default(1),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
  // Retired is not deleted: still readable by id and shown where already used, but not offered
  // for new use, and undone by restoring.
  retiredAt: timestamp("retired_at", { withTimezone: true }),
};

/**
 * An administrator-maintained vocabulary: its items are data, not code, because adding one needs
 * no release. A baseline item carries the catalogue key the import matched it by; an
 * administrator's own has none. Items are retired, never deleted. History is kept by core's
 * trigger.
 */
function vocabulary<const Name extends string>(name: Name) {
  return trainingSchema.table(
    name,
    {
      id: uuid("id").primaryKey(),
      name: text("name").notNull(),
      catalogueKey: text("catalogue_key"),
      ...lifecycle,
    },
    (table) => [uniqueIndex(`${name}_catalogue_key_idx`).on(table.catalogueKey)],
  );
}

/** Activity category (glossary). Ordered by `position`, the order the library groups by. */
export const activityCategory = trainingSchema.table(
  "activity_category",
  {
    id: uuid("id").primaryKey(),
    name: text("name").notNull(),
    catalogueKey: text("catalogue_key"),
    position: integer("position").notNull(),
    ...lifecycle,
  },
  (table) => [uniqueIndex("activity_category_catalogue_key_idx").on(table.catalogueKey)],
);

/** Exercise family (glossary). */
export const family = vocabulary("family");

/** Equipment (glossary). */
export const equipment = vocabulary("equipment");

/**
 * The code-defined muscle groups (`MUSCLE_GROUPS`), synced on migrate so the database knows every
 * id an exercise may name. Never deleted: a group leaves use by being marked retired.
 */
export const muscleGroup = trainingSchema.table("muscle_group", {
  id: text("id").primaryKey(),
  retired: boolean("retired").notNull(),
});

/**
 * The code-defined performance fields (`PERFORMANCE_FIELDS`), synced on migrate. The canonical
 * unit is kept so a sync that would change it, and so reinterpret recorded values, fails loudly.
 */
export const performanceField = trainingSchema.table("performance_field", {
  id: text("id").primaryKey(),
  valueType: text("value_type").notNull(),
  canonicalUnit: text("canonical_unit"),
  retired: boolean("retired").notNull(),
});

/**
 * Exercise (glossary), system and private in one table (ADR 0007's pattern): no owner is a system
 * exercise, an owner a private one, seen only by that user. Code-defined vocabularies (muscle
 * groups, performance fields) are stored by id in arrays, and the equipment requirement's needs
 * as equipment ids, so a history snapshot holds the whole definition (ADR 0013). History is kept
 * by core's trigger. Exercises are retired, not deleted; `deleted_at` is set only outside the
 * application, and then the exercise reads as removed everywhere.
 */
export const exercise = trainingSchema.table(
  "exercise",
  {
    id: uuid("id").primaryKey(),
    // A FK to core's user, for integrity only, is added in the migration.
    ownerId: uuid("owner_id"),
    name: text("name").notNull(),
    alternateNames: text("alternate_names").array().notNull(),
    description: text("description"),
    instructions: text("instructions").array().notNull(),
    activityCategoryId: uuid("activity_category_id").references(() => activityCategory.id),
    familyId: uuid("family_id").references(() => family.id),
    primaryMuscleGroups: text("primary_muscle_groups").array().notNull(),
    secondaryMuscleGroups: text("secondary_muscle_groups").array().notNull(),
    equipmentRequirement: text("equipment_requirement").$type<RequirementKind>().notNull(),
    /** With `needs`: every inner list must be met, by any one of its equipment ids. */
    equipmentNeeds: jsonb("equipment_needs").$type<string[][]>(),
    performanceFields: text("performance_fields").array().notNull(),
    laterality: text("laterality").$type<Laterality>().notNull(),
    loadBasis: text("load_basis").$type<LoadBasis>(),
    distanceScale: text("distance_scale").$type<DistanceScale>(),
    catalogueKey: text("catalogue_key"),
    ...lifecycle,
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (table) => [
    uniqueIndex("exercise_catalogue_key_idx").on(table.catalogueKey),
    // Serves "the user's own exercises" beside the system ones.
    index("exercise_owner_idx").on(table.ownerId).where(sql`${table.ownerId} IS NOT NULL`),
    check(
      "exercise_laterality_check",
      sql`${table.laterality} IN ('bilateral', 'unilateral', 'alternating')`,
    ),
    check(
      "exercise_load_basis_check",
      sql`(${table.loadBasis} IS NOT NULL) = ('load' = ANY(${table.performanceFields}))
        AND (${table.loadBasis} IS NULL OR ${table.loadBasis} IN ('total', 'per_implement'))`,
    ),
    check(
      "exercise_distance_scale_check",
      sql`(${table.distanceScale} IS NOT NULL) = ('distance' = ANY(${table.performanceFields}))
        AND (${table.distanceScale} IS NULL OR ${table.distanceScale} IN ('short', 'long'))`,
    ),
    check(
      "exercise_equipment_check",
      sql`(${table.equipmentRequirement} IN ('unknown', 'none') AND ${table.equipmentNeeds} IS NULL)
        OR (${table.equipmentRequirement} = 'needs' AND jsonb_typeof(${table.equipmentNeeds}) = 'array'
          AND jsonb_array_length(${table.equipmentNeeds}) > 0)`,
    ),
    // A system exercise always states its activity and its equipment; a private one may not yet.
    check(
      "exercise_system_check",
      sql`${table.ownerId} IS NOT NULL OR (${table.activityCategoryId} IS NOT NULL AND ${table.equipmentRequirement} <> 'unknown')`,
    ),
    // Only the baseline import gives a catalogue key, and only to system exercises.
    check(
      "exercise_catalogue_key_check",
      sql`${table.catalogueKey} IS NULL OR ${table.ownerId} IS NULL`,
    ),
  ],
);

export type ExerciseRow = typeof exercise.$inferSelect;
export type NewExerciseRow = typeof exercise.$inferInsert;

/**
 * A favourite: an exercise a user marked to find again, private to them. Unmarking
 * deletes the row; history is kept by core's trigger. A favourite outlives its exercise's
 * retirement, as the exercise is still readable by id.
 */
export const favourite = trainingSchema.table(
  "favourite",
  {
    id: uuid("id").primaryKey(),
    // A FK to core's user, for integrity only, is added in the migration.
    userId: uuid("user_id").notNull(),
    exerciseId: uuid("exercise_id")
      .notNull()
      .references(() => exercise.id),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
  },
  (table) => [uniqueIndex("favourite_user_exercise_idx").on(table.userId, table.exerciseId)],
);

/**
 * A personal tag: a name a user gives to exercises and routines to organize them for
 * themselves, private to them. Both refer to it by id, so a rename applies everywhere. Code
 * never reads what a name means: a tag named like an activity is still only the user's tag.
 * Names are unique per user, ignoring case, so typing one the user already has finds it.
 */
export const personalTag = trainingSchema.table(
  "personal_tag",
  {
    id: uuid("id").primaryKey(),
    // A FK to core's user, for integrity only, is added in the migration.
    ownerId: uuid("owner_id").notNull(),
    name: text("name").notNull(),
    version: integer("version").notNull().default(1),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
  },
  (table) => [
    uniqueIndex("personal_tag_owner_name_idx").on(table.ownerId, sql`lower(${table.name})`),
  ],
);

/**
 * A personal tag on an exercise, a system one or the user's own: the exercise itself is never
 * changed. Taking a tag off deletes the row; history is kept by core's trigger.
 */
export const exercisePersonalTag = trainingSchema.table(
  "exercise_personal_tag",
  {
    id: uuid("id").primaryKey(),
    personalTagId: uuid("personal_tag_id")
      .notNull()
      .references(() => personalTag.id),
    exerciseId: uuid("exercise_id")
      .notNull()
      .references(() => exercise.id),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
  },
  (table) => [
    uniqueIndex("exercise_personal_tag_tag_exercise_idx").on(table.personalTagId, table.exerciseId),
  ],
);

/**
 * A user's available equipment (glossary), private to them: one row per user, made on their
 * first save. Its `equipment` is null once they clear it back to not set up, empty when they have
 * none, else their items. Retired items stay listed. History is kept by core's trigger.
 */
export const availableEquipment = trainingSchema.table(
  "available_equipment",
  {
    id: uuid("id").primaryKey(),
    // A FK to core's user, for integrity only, is added in the migration.
    userId: uuid("user_id").notNull(),
    equipment: uuid("equipment").array(),
    version: integer("version").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
  },
  (table) => [uniqueIndex("available_equipment_user_idx").on(table.userId)],
);

/**
 * A reference link (glossary) on an exercise: an https address on a site `reference-links.ts`
 * allows, with an optional label. It belongs to its exercise, so it is seen by whoever can see
 * the exercise and changed by whoever may change it. Listed in the order added. Removing one sets
 * `deleted_at`; history is kept by core's trigger.
 */
export const referenceLink = trainingSchema.table(
  "reference_link",
  {
    id: uuid("id").primaryKey(),
    exerciseId: uuid("exercise_id")
      .notNull()
      .references(() => exercise.id),
    url: text("url").notNull(),
    label: text("label"),
    version: integer("version").notNull().default(1),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (table) => [
    index("reference_link_exercise_idx")
      .on(table.exerciseId, table.createdAt)
      .where(sql`${table.deletedAt} IS NULL`),
  ],
);

/**
 * A routine (glossary), Wellkin's and private in one table, as exercises are: no owner is a
 * Wellkin routine, an owner a private one, seen only by that user. Its steps are one document
 * (ADR 0017), so a history snapshot holds the whole prescription. `exercise_ids` repeats the
 * exercises the document names, written from it in the same save, so routines can be found by
 * exercise without searching documents. History is kept by core's trigger. Routines are retired,
 * not deleted; `deleted_at` is set only outside the application.
 */
export const routine = trainingSchema.table(
  "routine",
  {
    id: uuid("id").primaryKey(),
    // A FK to core's user, for integrity only, is added in the migration.
    ownerId: uuid("owner_id"),
    name: text("name").notNull(),
    description: text("description"),
    level: text("level").$type<RoutineLevel>(),
    note: text("note"),
    steps: jsonb("steps").$type<RoutineStep[]>().notNull(),
    exerciseIds: uuid("exercise_ids").array().notNull(),
    ...lifecycle,
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (table) => [
    // Serves "the user's own routines" beside Wellkin's.
    index("routine_owner_idx").on(table.ownerId).where(sql`${table.ownerId} IS NOT NULL`),
    // Serves "which routines use this exercise".
    index("routine_exercise_ids_idx").using("gin", table.exerciseIds),
    check(
      "routine_level_check",
      sql`${table.level} IS NULL OR ${table.level} IN ('beginner', 'intermediate', 'advanced')`,
    ),
    check("routine_steps_check", sql`jsonb_typeof(${table.steps}) = 'array'`),
  ],
);

export type RoutineRow = typeof routine.$inferSelect;

/** Keeps the names of Wellkin's groups apart, ignoring case. */
export const SYSTEM_NAME_INDEX = "routine_group_system_name_idx";

/**
 * A group of routines (glossary): one row with its routines' ids in order, so a history snapshot
 * holds the whole group (ADR 0017). No owner is Wellkin's, the only ones there are yet. Who sees
 * it is never stored but worked out on each read (`group-visibility.ts`). It is retired, never
 * deleted, and keeps the ids of routines retired since. History is kept by core's trigger.
 */
export const routineGroup = trainingSchema.table(
  "routine_group",
  {
    id: uuid("id").primaryKey(),
    // A FK to core's user, for integrity only, is added in the migration.
    ownerId: uuid("owner_id"),
    name: text("name").notNull(),
    level: text("level").$type<RoutineLevel>(),
    description: text("description"),
    routineIds: uuid("routine_ids").array().notNull(),
    ...lifecycle,
  },
  (table) => [
    uniqueIndex(SYSTEM_NAME_INDEX)
      .on(sql`lower(${table.name})`)
      .where(sql`${table.ownerId} IS NULL`),
    check(
      "routine_group_level_check",
      sql`${table.level} IS NULL OR ${table.level} IN ('beginner', 'intermediate', 'advanced')`,
    ),
    check("routine_group_routine_ids_check", sql`cardinality(${table.routineIds}) > 0`),
  ],
);

export type RoutineGroupRow = typeof routineGroup.$inferSelect;

/**
 * A favourite routine: a routine a user marked to find again, private to them, as `favourite`
 * is for exercises, whose rows and history it leaves as they are (#343). Unmarking deletes the
 * row; history is kept by core's trigger. It outlives its routine's retirement.
 */
export const routineFavourite = trainingSchema.table(
  "routine_favourite",
  {
    id: uuid("id").primaryKey(),
    // A FK to core's user, for integrity only, is added in the migration.
    userId: uuid("user_id").notNull(),
    routineId: uuid("routine_id")
      .notNull()
      .references(() => routine.id),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
  },
  (table) => [uniqueIndex("routine_favourite_user_routine_idx").on(table.userId, table.routineId)],
);

/**
 * A personal tag on a routine, a Wellkin one or the user's own: the routine itself is never
 * changed. The tag is one the user may have on exercises too (`personalTag`). Taking it off
 * deletes the row; history is kept by core's trigger.
 */
export const routinePersonalTag = trainingSchema.table(
  "routine_personal_tag",
  {
    id: uuid("id").primaryKey(),
    personalTagId: uuid("personal_tag_id")
      .notNull()
      .references(() => personalTag.id),
    routineId: uuid("routine_id")
      .notNull()
      .references(() => routine.id),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
  },
  (table) => [
    uniqueIndex("routine_personal_tag_tag_routine_idx").on(table.personalTagId, table.routineId),
  ],
);

export type ReferenceLinkRow = typeof referenceLink.$inferSelect;

/** Raw bytes, as Postgres `bytea`. */
const bytes = customType<{ data: Buffer; driverData: Buffer }>({ dataType: () => "bytea" });

/**
 * A reference image (glossary) on an exercise, re-encoded by the server: the image as WebP at most
 * 1600 px on its long edge, its size, and a thumbnail at most 320 px. It belongs to its exercise
 * and is seen by whoever sees that. Never changed, only added and removed, and removal deletes it:
 * no history (#240), as a snapshot of every image would cost several times its size.
 */
export const exerciseImage = trainingSchema.table(
  "exercise_image",
  {
    id: uuid("id").primaryKey(),
    exerciseId: uuid("exercise_id")
      .notNull()
      .references(() => exercise.id),
    image: bytes("image").notNull(),
    width: integer("width").notNull(),
    height: integer("height").notNull(),
    thumbnail: bytes("thumbnail").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
  },
  (table) => [index("exercise_image_exercise_idx").on(table.exerciseId, table.createdAt)],
);
