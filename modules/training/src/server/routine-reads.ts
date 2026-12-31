import { CapabilityError, ErrorCode, LOCALE } from "@wellkin/core";
import type { CapabilityContext } from "@wellkin/core/server";
import { and, eq, inArray, isNull, or, type SQL } from "drizzle-orm";
import { activityKindOf } from "../routine/activity-kind.ts";
import { paceBasisOf } from "../routine/pace-basis.ts";
import { exercisesIn } from "../routine/routine-document.ts";
import { groupOf, RoutineGroup } from "../routine/routine-group.ts";
import { isReady } from "../routine/routine-readiness.ts";
import { ExerciseOrigin } from "../vocabulary/exercise-terms.ts";
import type { VocabularyItem } from "./exercise-output.ts";
import {
  ExerciseState,
  type Routine,
  type RoutineExercise,
  type RoutineSummary,
} from "./routine-output.ts";
import {
  activityCategory,
  equipment,
  type ExerciseRow,
  exercise,
  family,
  routine,
  type RoutineRow,
} from "./schema.ts";

// How Training's reads see routines: Wellkin's and the caller's own, never another user's, and
// never one deleted outside the application.

type User = CapabilityContext<"user">;
/** A user-scoped or a global (administrator) capability's context. */
type EitherScope = CapabilityContext;

/** The routines `ctx`'s user may see, narrowed by `where`. */
export const visibleRoutines = (ctx: User, where?: SQL) =>
  ctx.db
    .select()
    .from(routine)
    .where(
      and(
        isNull(routine.deletedAt),
        or(isNull(routine.ownerId), eq(routine.ownerId, ctx.userId)),
        where,
      ),
    );

/**
 * The routine `id` as the user sees it, retired or not ready ones included, or `not_found`: one
 * that does not exist, is deleted or is another user's are hidden alike.
 */
export async function findVisibleRoutine(ctx: User, id: string): Promise<RoutineRow> {
  const [row] = await visibleRoutines(ctx, eq(routine.id, id));
  if (!row) throw new CapabilityError(ErrorCode.NotFound, "No such routine", { id });
  return row;
}

interface UsedExercise extends RoutineExercise {
  primaryMuscleGroups: readonly string[];
}

interface UsedExercises {
  byId: ReadonlyMap<string, UsedExercise>;
}

const removed = (id: string): UsedExercise => ({
  id,
  state: ExerciseState.Removed,
  name: null,
  activityCategory: null,
  activityKind: null,
  paceBasis: paceBasisOf({ familyKey: null, equipmentKeys: [] }),
  primaryMuscleGroups: [],
});

/** The exercises `rows` use, as they are now, whatever became of them since. */
async function exercisesOf(ctx: EitherScope, rows: readonly RoutineRow[]): Promise<UsedExercises> {
  const ids = [...new Set(rows.flatMap(({ exerciseIds }) => exerciseIds))];
  if (ids.length === 0) return { byId: new Map() };
  // One after another: the reads share the capability's transaction. The vocabularies are small.
  const used = await ctx.db.select().from(exercise).where(inArray(exercise.id, ids));
  const categories = await ctx.db.select().from(activityCategory);
  const families = await ctx.db.select({ id: family.id, key: family.catalogueKey }).from(family);
  const items = await ctx.db
    .select({ id: equipment.id, key: equipment.catalogueKey })
    .from(equipment);
  const categoryById = new Map(categories.map((row) => [row.id, row]));
  const familyKeys = new Map(families.map(({ id, key }) => [id, key]));
  const equipmentKeys = new Map(items.map(({ id, key }) => [id, key]));

  const describe = (row: ExerciseRow): UsedExercise => {
    if (row.deletedAt !== null) return removed(row.id);
    const category = categoryById.get(row.activityCategoryId ?? "");
    const activity: VocabularyItem | null = category
      ? { id: category.id, name: category.name, retired: category.retiredAt !== null }
      : null;
    return {
      id: row.id,
      state: row.retiredAt === null ? ExerciseState.Current : ExerciseState.Retired,
      name: row.name,
      activityCategory: activity,
      activityKind: category ? activityKindOf(category.catalogueKey) : null,
      paceBasis: paceBasisOf({
        familyKey: familyKeys.get(row.familyId ?? "") ?? null,
        equipmentKeys: (row.equipmentNeeds ?? []).flat().map((id) => equipmentKeys.get(id) ?? null),
      }),
      primaryMuscleGroups: row.primaryMuscleGroups,
    };
  };
  const found = new Map(used.map((row) => [row.id, describe(row)]));
  return {
    byId: new Map(ids.map((id) => [id, found.get(id) ?? removed(id)])),
  };
}

const originOf = (row: RoutineRow) =>
  row.ownerId === null ? ExerciseOrigin.System : ExerciseOrigin.Private;

/** The activity categories of `row`'s exercises, in the order its steps first use them. */
function activitiesOf(row: RoutineRow, exercises: UsedExercises): VocabularyItem[] {
  const activities = new Map(
    exercisesIn(row.steps).flatMap(({ exerciseId: id }) => {
      const activity = exercises.byId.get(id)?.activityCategory;
      return activity ? [[activity.id, activity] as const] : [];
    }),
  );
  return [...activities.values()];
}

function summaryOf(row: RoutineRow, exercises: UsedExercises): RoutineSummary {
  const ready = isReady(row);
  return {
    id: row.id,
    name: row.name,
    origin: originOf(row),
    level: row.level,
    ready,
    group: groupOf({ steps: row.steps, ready }, (id) => exercises.byId.get(id)),
    activityCategories: activitiesOf(row, exercises),
  };
}

const GROUP_ORDER = Object.values(RoutineGroup);
const collator = new Intl.Collator(LOCALE, { sensitivity: "base", numeric: true });

/** `rows` as the catalogue lists them: by heading, in the headings' order, then by name. */
export async function summariesOf(
  ctx: EitherScope,
  rows: readonly RoutineRow[],
): Promise<RoutineSummary[]> {
  const exercises = await exercisesOf(ctx, rows);
  return rows
    .map((row) => summaryOf(row, exercises))
    .toSorted(
      (a, b) =>
        GROUP_ORDER.indexOf(a.group) - GROUP_ORDER.indexOf(b.group) ||
        collator.compare(a.name, b.name),
    );
}

/** `row` in full, with the exercises it uses as they are now. */
export async function describeRoutine(ctx: EitherScope, row: RoutineRow): Promise<Routine> {
  const exercises = await exercisesOf(ctx, [row]);
  return {
    id: row.id,
    name: row.name,
    origin: originOf(row),
    level: row.level,
    ready: isReady(row),
    activityCategories: activitiesOf(row, exercises),
    description: row.description,
    note: row.note,
    steps: row.steps,
    exercises: [...exercises.byId.values()].map(
      ({ primaryMuscleGroups: _muscles, ...used }) => used,
    ),
    retiredAt: row.retiredAt?.toISOString() ?? null,
    version: row.version,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}
