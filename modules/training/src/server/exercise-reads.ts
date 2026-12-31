import { CapabilityError, ErrorCode } from "@wellkin/core";
import { byName } from "../by-name.ts";
import type { CapabilityContext } from "@wellkin/core/server";
import { and, eq, inArray, isNull, or, type SQL } from "drizzle-orm";
import { activityKindOf } from "../routine/activity-kind.ts";
import { paceBasisOf } from "../routine/pace-basis.ts";
import type { AdoptedMeaning } from "../routine/routine-document.ts";
import { ExerciseOrigin, RequirementKind } from "../vocabulary/exercise-terms.ts";
import { inCatalogueOrder } from "../vocabulary/performance-fields.ts";
import type { Exercise, ExerciseSummary, Requirement, VocabularyItem } from "./exercise-output.ts";
import { activityCategory, equipment, type ExerciseRow, exercise, family } from "./schema.ts";

// How Training's user-scoped reads see exercises: system exercises and the caller's own, never
// another user's, and never one deleted outside the application.

type User = CapabilityContext<"user">;
/** A user-scoped or a global (administrator) capability's context. */
type EitherScope = CapabilityContext;

/** The exercises `ctx`'s user may see, narrowed by `where`. */
export const visibleExercises = (ctx: User, where?: SQL) =>
  ctx.db
    .select()
    .from(exercise)
    .where(
      and(
        isNull(exercise.deletedAt),
        or(isNull(exercise.ownerId), eq(exercise.ownerId, ctx.userId)),
        where,
      ),
    );

/**
 * The exercise `id` as the user sees it, retired ones included, or `not_found`: an exercise that
 * does not exist, is deleted or is another user's are hidden alike, so the answer never reveals
 * which.
 */
export async function findVisibleExercise(ctx: User, id: string): Promise<ExerciseRow> {
  const [row] = await visibleExercises(ctx, eq(exercise.id, id));
  if (!row) throw new CapabilityError(ErrorCode.NotFound, "No such exercise", { id });
  return row;
}

interface Vocabularies {
  activities: ReadonlyMap<string, VocabularyItem & { position: number }>;
  families: ReadonlyMap<string, VocabularyItem>;
  equipment: ReadonlyMap<string, VocabularyItem>;
  catalogueKeys: CatalogueKeys;
}

/** The baseline catalogue key of each vocabulary item, by id; null for an administrator's own. */
type CatalogueKeys = ReadonlyMap<string, string | null>;

export const catalogueKeysOf = (
  rows: readonly { id: string; catalogueKey: string | null }[],
): CatalogueKeys => new Map(rows.map((row) => [row.id, row.catalogueKey]));

/** What a routine goes by of `row`: the same whether it is read alone or with a routine. */
export function plannedAs(row: ExerciseRow, keys: CatalogueKeys) {
  const keyOf = (id: string | null) => keys.get(id ?? "") ?? null;
  return {
    activityKind:
      row.activityCategoryId === null ? null : activityKindOf(keyOf(row.activityCategoryId)),
    paceBasis: paceBasisOf({
      familyKey: keyOf(row.familyId),
      equipmentKeys: (row.equipmentNeeds ?? []).flat().map(keyOf),
    }),
  };
}

/** What `row` gives a target as it is now, for a step to adopt or be compared with (ADR 0015). */
export const meaningOf = (row: ExerciseRow): AdoptedMeaning => ({
  performanceFields: row.performanceFields,
  laterality: row.laterality,
  loadBasis: row.loadBasis,
  distanceScale: row.distanceScale,
});

/** A vocabulary row as an exercise names it. */
export const vocabularyItem = (row: {
  id: string;
  name: string;
  retiredAt: Date | null;
}): VocabularyItem => ({
  id: row.id,
  name: row.name,
  retired: row.retiredAt !== null,
});

/** The vocabulary items `rows` name, each fetched once in one query per vocabulary. */
export async function vocabulariesOf(
  ctx: EitherScope,
  rows: readonly ExerciseRow[],
): Promise<Vocabularies> {
  const ids = (pick: (row: ExerciseRow) => (string | null)[]) => [
    ...new Set(rows.flatMap(pick).filter((id): id is string => id !== null)),
  ];
  const activityIds = ids((row) => [row.activityCategoryId]);
  const familyIds = ids((row) => [row.familyId]);
  const equipmentIds = ids((row) => (row.equipmentNeeds ?? []).flat());
  // One after another: the reads share the capability's transaction.
  const activities =
    activityIds.length === 0
      ? []
      : await ctx.db
          .select()
          .from(activityCategory)
          .where(inArray(activityCategory.id, activityIds));
  const families =
    familyIds.length === 0
      ? []
      : await ctx.db.select().from(family).where(inArray(family.id, familyIds));
  const equipmentItems =
    equipmentIds.length === 0
      ? []
      : await ctx.db.select().from(equipment).where(inArray(equipment.id, equipmentIds));
  return {
    activities: new Map(
      activities.map((row) => [row.id, { ...vocabularyItem(row), position: row.position }]),
    ),
    families: new Map(families.map((row) => [row.id, vocabularyItem(row)])),
    equipment: new Map(equipmentItems.map((row) => [row.id, vocabularyItem(row)])),
    catalogueKeys: catalogueKeysOf([...activities, ...families, ...equipmentItems]),
  };
}

function lookUp<T>(map: ReadonlyMap<string, T>, id: string): T {
  const found = map.get(id);
  // Vocabulary items are retired, never deleted, so every id an exercise names is stored.
  if (found === undefined) throw new Error(`Training vocabulary item ${id} is missing`);
  return found;
}

/** The muscle groups `row` works; both empty when it doesn't say. */
export const muscleGroupsOf = (row: ExerciseRow) => ({
  primary: row.primaryMuscleGroups,
  secondary: row.secondaryMuscleGroups,
});

/** What `row` needs, its equipment named from `vocabularies`. */
export function requirementOf(
  row: ExerciseRow,
  vocabularies: Pick<Vocabularies, "equipment">,
): Requirement {
  if (row.equipmentRequirement !== RequirementKind.Needs) return { kind: row.equipmentRequirement };
  return {
    kind: RequirementKind.Needs,
    needs: (row.equipmentNeeds ?? []).map((need) =>
      need.map((id) => lookUp(vocabularies.equipment, id)),
    ),
  };
}

/** The activity `row` names, if it does. */
export function activityOf(row: ExerciseRow, vocabularies: Vocabularies): VocabularyItem | null {
  if (row.activityCategoryId === null) return null;
  const { position: _, ...activity } = lookUp(vocabularies.activities, row.activityCategoryId);
  return activity;
}

/** `row` as the library lists it. */
export function summaryOf(row: ExerciseRow, vocabularies: Vocabularies): ExerciseSummary {
  return {
    id: row.id,
    name: row.name,
    alternateNames: row.alternateNames,
    origin: row.ownerId === null ? ExerciseOrigin.System : ExerciseOrigin.Private,
    activityCategory: activityOf(row, vocabularies),
    equipmentRequirement: requirementOf(row, vocabularies),
    family: row.familyId === null ? null : lookUp(vocabularies.families, row.familyId),
    muscleGroups: muscleGroupsOf(row),
    retiredAt: row.retiredAt?.toISOString() ?? null,
  };
}

/** `row` in full, with its vocabulary items fetched. */
export async function describeExercise(ctx: EitherScope, row: ExerciseRow): Promise<Exercise> {
  return exerciseOf(row, await vocabulariesOf(ctx, [row]));
}

/** `row` in full. */
export function exerciseOf(row: ExerciseRow, vocabularies: Vocabularies): Exercise {
  return {
    ...summaryOf(row, vocabularies),
    description: row.description,
    instructions: row.instructions,
    performanceFields: inCatalogueOrder(row.performanceFields),
    laterality: row.laterality,
    loadBasis: row.loadBasis,
    distanceScale: row.distanceScale,
    version: row.version,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

/**
 * Library order: by activity category, in the categories' own order, with exercises that state
 * none last; then by name.
 */
export function inLibraryOrder(
  rows: readonly ExerciseRow[],
  vocabularies: Vocabularies,
): ExerciseRow[] {
  const position = (row: ExerciseRow) =>
    row.activityCategoryId === null
      ? Number.POSITIVE_INFINITY
      : lookUp(vocabularies.activities, row.activityCategoryId).position;
  return rows.toSorted((a, b) => position(a) - position(b) || byName(a, b));
}
