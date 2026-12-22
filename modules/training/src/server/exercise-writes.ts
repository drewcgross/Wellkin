import { CapabilityError, ErrorCode } from "@wellkin/core";
import type { CapabilityContext } from "@wellkin/core/server";
import { and, eq, inArray, isNull, sql } from "drizzle-orm";
import {
  definitionViolations,
  type ExerciseDefinition,
  ExerciseRule,
  NOTHING_KEPT,
  systemViolations,
  type Violation,
} from "../exercise-definition.ts";
import { RequirementKind } from "../vocabulary/exercise-terms.ts";
import { activityCategory, equipment, type ExerciseRow, exercise, family } from "./schema.ts";

// How Training's capabilities write exercises: a user only their own private ones, an
// administrator only system ones, and only with a definition that keeps every rule.

type User = CapabilityContext<"user">;
/** Either scope: what a write needs of its context is its transaction. */
type Any = CapabilityContext;

/** How many private exercises one user may have, retired ones included. */
export const MAX_PRIVATE_EXERCISES = 1000;

/**
 * Fails with rule_violation `too_many` on `id` when the user already has as many exercises as
 * they may: a new one, made or copied, would be one too many.
 */
export async function assertRoomForAnother(ctx: User): Promise<void> {
  const [owned] = await ctx.db
    .select({ count: sql<number>`count(*)::int` })
    .from(exercise)
    .where(eq(exercise.ownerId, ctx.userId));
  if ((owned?.count ?? 0) >= MAX_PRIVATE_EXERCISES) {
    throw new CapabilityError(ErrorCode.RuleViolation, "Too many exercises", {
      violations: [{ field: "id", rule: ExerciseRule.TooMany }],
    });
  }
}

/**
 * The user's own exercise `id`, retired or not, or `not_found`: a system exercise, another user's,
 * a deleted one and a missing one are alike, as none of them is the user's to change.
 */
export async function findOwnExercise(ctx: User, id: string): Promise<ExerciseRow> {
  const [row] = await ctx.db
    .select()
    .from(exercise)
    .where(and(eq(exercise.id, id), eq(exercise.ownerId, ctx.userId), isNull(exercise.deletedAt)));
  if (!row) throw new CapabilityError(ErrorCode.NotFound, "No such private exercise", { id });
  return row;
}

/**
 * The system exercise `id`, retired or not, or `not_found`: a user's private exercise, a deleted
 * one and a missing one are alike, as none of them is an administrator's to change (ADR 0012).
 */
export async function findSystemExercise(ctx: Any, id: string): Promise<ExerciseRow> {
  const [row] = await ctx.db
    .select()
    .from(exercise)
    .where(and(eq(exercise.id, id), isNull(exercise.ownerId), isNull(exercise.deletedAt)));
  if (!row) throw new CapabilityError(ErrorCode.NotFound, "No such system exercise", { id });
  return row;
}

const neededBy = (row: Pick<ExerciseRow, "equipmentNeeds"> | null) =>
  (row?.equipmentNeeds ?? []).flat();

type VocabularyTable = typeof family | typeof equipment | typeof activityCategory;

/**
 * The rule `ids` of one vocabulary break, if any: an id the vocabulary doesn't have, or a retired
 * item the exercise doesn't name already (`kept`).
 */
async function vocabularyViolation(
  ctx: Any,
  table: VocabularyTable,
  ids: readonly string[],
  kept: readonly (string | null)[],
): Promise<ExerciseRule | undefined> {
  if (ids.length === 0) return undefined;
  const stored = await ctx.db
    .select({ id: table.id, retiredAt: table.retiredAt })
    .from(table)
    .where(inArray(table.id, [...ids]));
  if (new Set(ids).size !== stored.length) return ExerciseRule.Unknown;
  return stored.some((row) => row.retiredAt !== null && !kept.includes(row.id))
    ? ExerciseRule.Retired
    : undefined;
}

/**
 * Fails with rule_violation unless `definition` keeps every rule, the stored vocabularies'
 * included. `stored` is the exercise as it is, whose retired items may stay. A `system` exercise
 * also keeps the rules only system exercises have.
 */
export async function assertDefinition(
  ctx: Any,
  definition: ExerciseDefinition,
  stored: ExerciseRow | null,
  { system = false }: { system?: boolean } = {},
): Promise<void> {
  const kept = stored
    ? {
        muscleGroups: [...stored.primaryMuscleGroups, ...stored.secondaryMuscleGroups],
        performanceFields: stored.performanceFields,
      }
    : NOTHING_KEPT;
  const requirement = definition.equipmentRequirement;
  // One after another: the reads share the capability's transaction.
  const activity = await vocabularyViolation(
    ctx,
    activityCategory,
    definition.activityCategoryId === null ? [] : [definition.activityCategoryId],
    [stored?.activityCategoryId ?? null],
  );
  const familyRule = await vocabularyViolation(
    ctx,
    family,
    definition.familyId === null ? [] : [definition.familyId],
    [stored?.familyId ?? null],
  );
  const equipmentRule = await vocabularyViolation(
    ctx,
    equipment,
    requirement.kind === RequirementKind.Needs ? [...new Set(requirement.needs.flat())] : [],
    neededBy(stored),
  );
  const fromVocabularies: Violation[] = [
    ...(activity ? [{ field: "activityCategoryId", rule: activity }] : []),
    ...(familyRule ? [{ field: "familyId", rule: familyRule }] : []),
    ...(equipmentRule ? [{ field: "equipmentRequirement", rule: equipmentRule }] : []),
  ];
  const code = [
    ...definitionViolations(definition, kept),
    ...(system ? systemViolations(definition) : []),
  ].filter(({ field }) => !fromVocabularies.some((violation) => violation.field === field));
  const violations = [...code, ...fromVocabularies];
  if (violations.length > 0) {
    throw new CapabilityError(ErrorCode.RuleViolation, "The exercise breaks a rule", {
      violations,
    });
  }
}

/** The exercise table's columns that hold `definition`. */
export function definitionColumns(definition: ExerciseDefinition) {
  const requirement = definition.equipmentRequirement;
  return {
    name: definition.name,
    alternateNames: definition.alternateNames,
    description: definition.description,
    instructions: definition.instructions,
    activityCategoryId: definition.activityCategoryId,
    familyId: definition.familyId,
    primaryMuscleGroups: definition.muscleGroups.primary,
    secondaryMuscleGroups: definition.muscleGroups.secondary,
    equipmentRequirement: requirement.kind,
    equipmentNeeds: requirement.kind === RequirementKind.Needs ? requirement.needs : null,
    performanceFields: definition.performanceFields,
    laterality: definition.laterality,
    loadBasis: definition.loadBasis,
    distanceScale: definition.distanceScale,
  };
}

/** The definition `row` holds. */
export function definitionOfRow(row: ExerciseRow): ExerciseDefinition {
  return {
    name: row.name,
    alternateNames: row.alternateNames,
    description: row.description,
    instructions: row.instructions,
    activityCategoryId: row.activityCategoryId,
    familyId: row.familyId,
    muscleGroups: { primary: row.primaryMuscleGroups, secondary: row.secondaryMuscleGroups },
    equipmentRequirement:
      row.equipmentRequirement === RequirementKind.Needs
        ? { kind: RequirementKind.Needs, needs: row.equipmentNeeds ?? [] }
        : { kind: row.equipmentRequirement },
    performanceFields: row.performanceFields,
    laterality: row.laterality,
    loadBasis: row.loadBasis,
    distanceScale: row.distanceScale,
  };
}

/** Whether `row` holds `definition` as it is, so a retried create can replay it. */
export const holds = (row: ExerciseRow, definition: ExerciseDefinition): boolean =>
  JSON.stringify(definitionColumns(definitionOfRow(row))) ===
  JSON.stringify(definitionColumns(definition));
