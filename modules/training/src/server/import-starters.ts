import { type Database, uuidV5 } from "@wellkin/core/server";
import { sql } from "drizzle-orm";
import type { BaselineExercise } from "../baseline/baseline.ts";
import { withMeanings } from "../routine/adopted-meaning.ts";
import { exercisesIn, type RoutineStep, routineStepsInput } from "../routine/routine-document.ts";
import { stepBuilder } from "../seed/routine-steps.ts";
import type { StarterGroup, StarterRoutine, Starters } from "../starter/starter.ts";
import { baselineId } from "./import-baseline.ts";
import { routine, routineGroup } from "./schema.ts";
import { asSystem } from "./system-writes.ts";

// A migrate has no injected clock: what it inserts is created when the deployment migrates.
const stamped = { createdAt: sql`now()`, updatedAt: sql`now()` };

/**
 * A starter routine's steps as they are stored. Each exercise step adopts the meaning
 * `exercises` gives its exercise, the one it was written for, rather than the stored one: an
 * administrator's change to an exercise shows on the routine as on any other, and never stops a
 * migrate. Throws on an exercise that `exercises` lacks.
 */
export function starterSteps(
  { key, steps }: StarterRoutine,
  exercises: readonly BaselineExercise[],
): RoutineStep[] {
  const byKey = new Map(exercises.map((entry) => [entry.key, entry]));
  const byId = new Map<string, BaselineExercise>();
  const idOf = (catalogueKey: string) => {
    const entry = byKey.get(catalogueKey);
    if (!entry) {
      throw new Error(
        `Starter routine ${key} names exercise ${catalogueKey}, which the baseline lacks`,
      );
    }
    const id = baselineId("exercise", catalogueKey);
    byId.set(id, entry);
    return id;
  };
  const routineId = baselineId("routine", key);
  let made = 0;
  const build = stepBuilder(() => uuidV5(String(++made), routineId));
  return withMeanings(routineStepsInput.parse(steps(build, idOf)), ({ exerciseId }) => {
    const entry = byId.get(exerciseId);
    return (
      entry && {
        performanceFields: [...entry.performanceFields],
        laterality: entry.laterality,
        loadBasis: entry.loadBasis,
        distanceScale: entry.distanceScale,
      }
    );
  });
}

function routineRow(starter: StarterRoutine, exercises: readonly BaselineExercise[]) {
  const steps = starterSteps(starter, exercises);
  return {
    id: baselineId("routine", starter.key),
    ownerId: null,
    name: starter.name,
    description: starter.description,
    level: starter.level,
    note: starter.note,
    steps,
    exerciseIds: [...new Set(exercisesIn(steps).map(({ exerciseId }) => exerciseId))],
    ...stamped,
  };
}

function groupRow(group: StarterGroup, routines: ReadonlySet<string>) {
  const unknown = group.routines.find((key) => !routines.has(key));
  if (unknown !== undefined) {
    throw new Error(`Starter group ${group.key} names routine ${unknown}, which isn't a starter`);
  }
  return {
    id: baselineId("routine-group", group.key),
    ownerId: null,
    name: group.name,
    description: group.description,
    level: group.level,
    routineIds: group.routines.map((key) => baselineId("routine", key)),
    ...stamped,
  };
}

/**
 * Imports the starter routines and groups, insert-only, on every migrate, after the baseline
 * catalogue whose `exercises` they use: one whose id is stored is never touched, so an
 * administrator's edits win and a retired or deleted one stays so. A group is also left out while
 * another of Wellkin's groups has its name. Throws, importing nothing, on a reference that
 * doesn't exist.
 */
export async function importStarters(
  db: Database,
  { routines, groups }: Starters,
  exercises: readonly BaselineExercise[],
): Promise<void> {
  const keys = new Set(routines.map(({ key }) => key));
  const routineRows = routines.map((starter) => routineRow(starter, exercises));
  const groupRows = groups.map((group) => groupRow(group, keys));
  await asSystem(db, "training.import-starters", async (tx) => {
    if (routineRows.length > 0) {
      await tx.insert(routine).values(routineRows).onConflictDoNothing();
    }
    if (groupRows.length > 0) {
      await tx.insert(routineGroup).values(groupRows).onConflictDoNothing();
    }
  });
}
