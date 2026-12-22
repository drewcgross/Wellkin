import type { Transaction } from "@wellkin/core/server";
import { eq, inArray } from "drizzle-orm";
import type { DistanceScale, Laterality, LoadBasis } from "../vocabulary/exercise-terms.ts";
import { muscleGroupOf } from "../vocabulary/muscle-groups.ts";
import {
  DISTANCE_FIELD,
  LOAD_FIELD,
  inCatalogueOrder,
  performanceFieldOf,
} from "../vocabulary/performance-fields.ts";
import { activityCategory, equipment, exercise, family, referenceLink } from "../server/schema.ts";

/** An equipment item or exercise family a seed adds, as an administrator would. */
export interface SeedVocabularyItem {
  id: string;
  name: string;
  retiredAt?: Date | null;
}

/** An exercise a seed adds: a system exercise when `ownerId` is null, else that user's own. */
export interface SeedExercise {
  id: string;
  ownerId: string | null;
  name: string;
  alternateNames?: readonly string[];
  description?: string | null;
  instructions?: readonly string[];
  /** An activity category's catalogue key: the categories are part of the baseline. */
  activity: string | null;
  /** A family seeded with `writeSeedVocabulary`. */
  familyId?: string | null;
  muscleGroups?: { primary: readonly string[]; secondary: readonly string[] };
  /** `needs` names equipment seeded with `writeSeedVocabulary`. */
  equipment:
    | { kind: "unknown" }
    | { kind: "none" }
    | { kind: "needs"; needs: readonly (readonly string[])[] };
  performanceFields: readonly string[];
  laterality?: Laterality;
  loadBasis?: LoadBasis;
  distanceScale?: DistanceScale | null;
  retiredAt?: Date | null;
}

/**
 * Writes equipment or exercise families straight to the module's table, as the caller's seed
 * transaction, each created at `now`. Seeded items have no catalogue key: the baseline import
 * never matches them.
 */
export async function writeSeedVocabulary(
  tx: Transaction,
  kind: "equipment" | "family",
  items: readonly SeedVocabularyItem[],
  now: Date,
): Promise<void> {
  if (items.length === 0) return;
  await tx
    .insert(kind === "equipment" ? equipment : family)
    .values(
      items.map(({ id, name, retiredAt = null }) => ({
        id,
        name,
        retiredAt,
        createdAt: now,
        updatedAt: now,
      })),
    )
    .onConflictDoNothing();
}

/**
 * Writes `exercises` straight to the module's tables, as the caller's seed transaction, each
 * created at `now`. An exercise already stored under its id is left alone, so system exercises
 * can be seeded by every seed run. Throws, so the seed rolls back, on a muscle group, performance
 * field or activity category the module doesn't have; the table's own checks refuse the rest.
 */
export async function writeSeedExercises(
  tx: Transaction,
  exercises: readonly SeedExercise[],
  now: Date,
): Promise<void> {
  if (exercises.length === 0) return;
  const activityKeys = [...new Set(exercises.flatMap(({ activity }) => activity ?? []))];
  const activities = new Map(
    (
      await tx
        .select({ id: activityCategory.id, key: activityCategory.catalogueKey })
        .from(activityCategory)
        .where(inArray(activityCategory.catalogueKey, activityKeys.length ? activityKeys : [""]))
    ).map(({ id, key }) => [key, id]),
  );
  const rows = exercises.map((seeded) => {
    const fail = (problem: string) => {
      throw new Error(`Seed exercise ${seeded.name}: ${problem}`);
    };
    const muscles = seeded.muscleGroups ?? { primary: [], secondary: [] };
    for (const id of [...muscles.primary, ...muscles.secondary]) {
      if (!muscleGroupOf(id)) fail(`no muscle group ${id}`);
    }
    for (const id of seeded.performanceFields) {
      if (!performanceFieldOf(id)) fail(`no performance field ${id}`);
    }
    const activityId = seeded.activity === null ? null : activities.get(seeded.activity);
    if (activityId === undefined) fail(`no activity category ${seeded.activity}`);
    const hasDistance = seeded.performanceFields.includes(DISTANCE_FIELD);
    return {
      id: seeded.id,
      ownerId: seeded.ownerId,
      name: seeded.name,
      alternateNames: [...(seeded.alternateNames ?? [])],
      description: seeded.description ?? null,
      instructions: [...(seeded.instructions ?? [])],
      activityCategoryId: activityId ?? null,
      familyId: seeded.familyId ?? null,
      primaryMuscleGroups: [...muscles.primary],
      secondaryMuscleGroups: [...muscles.secondary],
      equipmentRequirement: seeded.equipment.kind,
      equipmentNeeds:
        seeded.equipment.kind === "needs" ? seeded.equipment.needs.map((need) => [...need]) : null,
      performanceFields: inCatalogueOrder(seeded.performanceFields),
      laterality: seeded.laterality ?? "bilateral",
      loadBasis: seeded.performanceFields.includes(LOAD_FIELD)
        ? (seeded.loadBasis ?? "total")
        : null,
      distanceScale: hasDistance ? (seeded.distanceScale ?? "short") : null,
      retiredAt: seeded.retiredAt ?? null,
      createdAt: now,
      updatedAt: now,
    };
  });
  await tx.insert(exercise).values(rows).onConflictDoNothing({ target: exercise.id });
}

/** Removes exercise `id` everywhere, as a deletion outside the application does. */
export async function deleteSeedExercise(tx: Transaction, id: string, now: Date): Promise<void> {
  await tx.update(exercise).set({ deletedAt: now }).where(eq(exercise.id, id));
}

/** A reference link a seed puts on an exercise, as its owner or an administrator would. */
export interface SeedReferenceLink {
  id: string;
  exerciseId: string;
  url: string;
  label?: string | null;
}

/**
 * Writes `links` as given, in order, a millisecond apart so they list in that order. The address
 * isn't checked, so a seed can hold one on a site the list no longer allows.
 */
export async function writeSeedReferenceLinks(
  tx: Transaction,
  links: readonly SeedReferenceLink[],
  now: Date,
): Promise<void> {
  if (links.length === 0) return;
  await tx
    .insert(referenceLink)
    .values(
      links.map(({ label = null, ...link }, index) => {
        const at = new Date(now.getTime() + index);
        return { ...link, label, createdAt: at, updatedAt: at };
      }),
    )
    .onConflictDoNothing();
}
