import { CapabilityError, ErrorCode } from "@wellkin/core";
import { defineCapability, snapshotAsOf } from "@wellkin/core/server";
import { z } from "zod";
import {
  DistanceScale,
  Laterality,
  LoadBasis,
  RequirementKind,
} from "../vocabulary/exercise-terms.ts";
import { LOAD_FIELD } from "../vocabulary/performance-fields.ts";
import { exerciseOutput } from "./exercise-output.ts";
import { describeExercise, findVisibleExercise } from "./exercise-reads.ts";
import { type ExerciseRow, exercise } from "./schema.ts";

// A definition as it was when it was used (ADR 0013): Routines and Workout Logging will refer to
// an exercise by its id and a time they choose, and read it back through this.

const timestamp = z.iso.datetime({ offset: true }).transform((value) => new Date(value));

/**
 * An exercise's history snapshot (snake_case, as stored). A column added to `exercise` later is
 * missing from older snapshots, so it must be optional here, with a default that keeps their
 * meaning (docs/coding-standards/persistence.md, "Change a history-enabled table additively").
 */
const snapshot = z
  .object({
    id: z.uuid(),
    owner_id: z.uuid().nullable(),
    name: z.string(),
    alternate_names: z.array(z.string()),
    description: z.string().nullable(),
    instructions: z.array(z.string()),
    activity_category_id: z.uuid().nullable(),
    family_id: z.uuid().nullable(),
    primary_muscle_groups: z.array(z.string()),
    secondary_muscle_groups: z.array(z.string()),
    equipment_requirement: z.enum(RequirementKind),
    equipment_needs: z.array(z.array(z.uuid())).nullable(),
    performance_fields: z.array(z.string()),
    laterality: z.enum(Laterality),
    // Snapshots before #284 hold total on an exercise without load, which counts no load.
    load_basis: z.enum(LoadBasis).nullable(),
    distance_scale: z.enum(DistanceScale).nullable(),
    catalogue_key: z.string().nullable(),
    version: z.number().int(),
    created_at: timestamp,
    updated_at: timestamp,
    retired_at: timestamp.nullable(),
    deleted_at: timestamp.nullable(),
  })
  .transform(
    (row): ExerciseRow => ({
      id: row.id,
      ownerId: row.owner_id,
      name: row.name,
      alternateNames: row.alternate_names,
      description: row.description,
      instructions: row.instructions,
      activityCategoryId: row.activity_category_id,
      familyId: row.family_id,
      primaryMuscleGroups: row.primary_muscle_groups,
      secondaryMuscleGroups: row.secondary_muscle_groups,
      equipmentRequirement: row.equipment_requirement,
      equipmentNeeds: row.equipment_needs,
      performanceFields: row.performance_fields,
      laterality: row.laterality,
      loadBasis: row.performance_fields.includes(LOAD_FIELD) ? row.load_basis : null,
      distanceScale: row.distance_scale,
      catalogueKey: row.catalogue_key,
      version: row.version,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      retiredAt: row.retired_at,
      deletedAt: row.deleted_at,
    }),
  );

export const getExerciseAsOf = defineCapability({
  id: "modules.training.getExerciseAsOf",
  kind: "query",
  description:
    "Get one exercise as it was at a given time: its definition then (name, description, instructions, muscle groups, equipment requirement, performance fields and the rest, as getExercise returns them), marked by retiredAt if it was retired then. Use it to read what an exercise meant when it was used, for example when a workout was done. Vocabulary items come with their current name. Fails with not_found if it didn't exist yet at that time, if it is another user's, or if it has since been removed.",
  input: z.strictObject({
    id: z.uuid().meta({ description: "The exercise's id." }),
    at: z.iso
      .datetime({ offset: true })
      .meta({ description: "The time to read it as of: an ISO instant." }),
  }),
  output: exerciseOutput,
  async handler(ctx, { id, at }) {
    // Whether it may be read is decided now: an exercise removed since reads as removed at every
    // time, so its history never shows what the removal hid.
    await findVisibleExercise(ctx, id);
    const stored = await snapshotAsOf(ctx.db, exercise, id, new Date(at));
    if (stored === null) {
      throw new CapabilityError(ErrorCode.NotFound, "No such exercise at that time", { id, at });
    }
    const row = snapshot.parse(stored);
    return describeExercise(ctx, row);
  },
});
