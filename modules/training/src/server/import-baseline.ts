import { type Database, type Transaction, uuidV5 } from "@wellkin/core/server";
import { isNotNull, sql } from "drizzle-orm";
import type { Baseline, BaselineExercise, BaselineItem } from "../baseline/baseline.ts";
import { RequirementKind } from "../vocabulary/exercise-terms.ts";
import { inCatalogueOrder } from "../vocabulary/performance-fields.ts";
import { activityCategory, equipment, exercise, family } from "./schema.ts";
import { asSystem } from "./system-writes.ts";

// Fixed forever: changing it changes the id of every baseline item in every deployment.
const BASELINE_NAMESPACE = "ab473d16-8bb6-476a-911a-28b58e9fdbd9";

type Kind = "activity" | "family" | "equipment" | "exercise" | "routine" | "routine-group";

/**
 * The id of a baseline item, or of a starter routine or group: the UUIDv5 of its kind and key, so
 * it is the same in every deployment.
 */
export const baselineId = (kind: Kind, key: string) => uuidV5(`${kind}:${key}`, BASELINE_NAMESPACE);

// A migrate has no injected clock: what it inserts is created when the deployment migrates.
const stamped = { createdAt: sql`now()`, updatedAt: sql`now()` };

const items = (kind: Kind, list: readonly BaselineItem[]) =>
  list.map(({ key, name }) => ({ id: baselineId(kind, key), name, catalogueKey: key, ...stamped }));

/**
 * Imports the baseline catalogue, insert-only, on every migrate: an item whose catalogue key is
 * not stored is inserted; one that is, is never touched, so an administrator's edits win and a
 * retired or deleted item stays so. Throws, importing nothing, when an exercise names a
 * vocabulary item that neither the baseline nor the database has under that key.
 */
export async function importBaseline(db: Database, baseline: Baseline): Promise<void> {
  await asSystem(db, "training.import-baseline", async (tx) => {
    if (baseline.activityCategories.length > 0) {
      await tx
        .insert(activityCategory)
        .values(
          items("activity", baseline.activityCategories).map((item, position) => ({
            ...item,
            position,
          })),
        )
        .onConflictDoNothing();
    }
    if (baseline.families.length > 0) {
      await tx.insert(family).values(items("family", baseline.families)).onConflictDoNothing();
    }
    if (baseline.equipment.length > 0) {
      await tx
        .insert(equipment)
        .values(items("equipment", baseline.equipment))
        .onConflictDoNothing();
    }
    if (baseline.exercises.length === 0) return;
    const keys = await storedKeys(tx);
    await tx
      .insert(exercise)
      .values(baseline.exercises.map((entry) => exerciseRow(entry, keys)))
      .onConflictDoNothing();
  });
}

type StoredKeys = Record<"activity" | "family" | "equipment", ReadonlyMap<string, string>>;

/** Every stored vocabulary item's id by catalogue key, retired ones included. */
async function storedKeys(tx: Transaction): Promise<StoredKeys> {
  const byKey = async (table: typeof family | typeof equipment | typeof activityCategory) =>
    new Map(
      (
        await tx
          .select({ id: table.id, key: table.catalogueKey })
          .from(table)
          .where(isNotNull(table.catalogueKey))
      ).map(({ id, key }) => [key ?? "", id]),
    );
  return {
    activity: await byKey(activityCategory),
    family: await byKey(family),
    equipment: await byKey(equipment),
  };
}

function exerciseRow(entry: BaselineExercise, keys: StoredKeys) {
  const idOf = (kind: keyof StoredKeys, key: string) => {
    const id = keys[kind].get(key);
    if (id === undefined) {
      throw new Error(
        `Baseline exercise ${entry.key} names ${kind} ${key}, which the baseline lacks`,
      );
    }
    return id;
  };
  return {
    id: baselineId("exercise", entry.key),
    ownerId: null,
    name: entry.name,
    alternateNames: [...entry.alternateNames],
    description: entry.description,
    instructions: [...entry.instructions],
    activityCategoryId: idOf("activity", entry.activity),
    familyId: entry.family === null ? null : idOf("family", entry.family),
    primaryMuscleGroups: [...entry.muscleGroups.primary],
    secondaryMuscleGroups: [...entry.muscleGroups.secondary],
    equipmentRequirement: entry.equipment.kind,
    equipmentNeeds:
      entry.equipment.kind === RequirementKind.Needs
        ? entry.equipment.needs.map((need) => need.map((key) => idOf("equipment", key)))
        : null,
    performanceFields: inCatalogueOrder(entry.performanceFields),
    laterality: entry.laterality,
    loadBasis: entry.loadBasis,
    distanceScale: entry.distanceScale,
    catalogueKey: entry.key,
    ...stamped,
  };
}
