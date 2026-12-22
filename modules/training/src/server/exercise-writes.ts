import { CapabilityError, ErrorCode } from "@wellkin/core";
import { type CapabilityContext, staleVersion } from "@wellkin/core/server";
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
/** A user-scoped or a global (administrator) capability's context: a write needs only its transaction. */
type EitherScope = CapabilityContext;

/** How many private exercises one user may have, retired ones included. */
export const MAX_PRIVATE_EXERCISES = 1000;

/**
 * How many system exercises there may be, retired ones and the baseline's included, so the
 * library and the administrators' list stay bounded and unpaged.
 */
export const MAX_SYSTEM_EXERCISES = 2000;

/**
 * Fails with rule_violation `too_many` on `id` when `owner` (null: the system) already has as
 * many exercises as it may: a new one, made or copied, would be one too many.
 */
export async function assertRoomForAnother(ctx: EitherScope, owner: string | null): Promise<void> {
  const [owned] = await ctx.db
    .select({ count: sql<number>`count(*)::int` })
    .from(exercise)
    .where(owner === null ? isNull(exercise.ownerId) : eq(exercise.ownerId, owner));
  const most = owner === null ? MAX_SYSTEM_EXERCISES : MAX_PRIVATE_EXERCISES;
  if ((owned?.count ?? 0) >= most) {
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
export async function findSystemExercise(ctx: EitherScope, id: string): Promise<ExerciseRow> {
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
  ctx: EitherScope,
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
  ctx: EitherScope,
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

/**
 * The exercise an earlier try of the same create stored under `id`, or undefined when there is
 * none. It must be `owner`'s (null: a system exercise), else `not_found`, and `matches` this try,
 * else `conflict`.
 */
export async function storedByEarlierTry(
  ctx: EitherScope,
  id: string,
  owner: string | null,
  matches: (row: ExerciseRow) => boolean,
): Promise<ExerciseRow | undefined> {
  const [existing] = await ctx.db.select().from(exercise).where(eq(exercise.id, id));
  if (!existing) return undefined;
  if (existing.ownerId !== owner || existing.deletedAt !== null) {
    const what = owner === null ? "No such system exercise" : "No such exercise";
    throw new CapabilityError(ErrorCode.NotFound, what, { id });
  }
  if (!matches(existing)) {
    throw new CapabilityError(ErrorCode.Conflict, "A different exercise already has this id");
  }
  return existing;
}

/** Stores a new exercise `id`, `owner`'s (null: a system exercise), holding `definition`. */
export async function insertExercise(
  ctx: EitherScope,
  id: string,
  owner: string | null,
  definition: ExerciseDefinition,
): Promise<ExerciseRow> {
  const now = ctx.clock.now();
  const [inserted] = await ctx.db
    .insert(exercise)
    .values({
      id,
      ownerId: owner,
      ...definitionColumns(definition),
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoNothing()
    .returning();
  if (!inserted) {
    // A concurrent call with the same id stored it first.
    throw new CapabilityError(ErrorCode.Conflict, "An exercise was just created with this id");
  }
  return inserted;
}

/**
 * Replaces `stored`'s definition with `definition`, bumping its version; `conflict` if it changed
 * since it was read.
 */
export async function replaceDefinition(
  ctx: EitherScope,
  stored: ExerciseRow,
  definition: ExerciseDefinition,
): Promise<ExerciseRow> {
  const [updated] = await ctx.db
    .update(exercise)
    .set({
      ...definitionColumns(definition),
      version: sql`${exercise.version} + 1`,
      updatedAt: ctx.clock.now(),
    })
    .where(and(eq(exercise.id, stored.id), eq(exercise.version, stored.version)))
    .returning();
  if (!updated) throw staleVersion("exercise", stored.version + 1);
  return updated;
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
