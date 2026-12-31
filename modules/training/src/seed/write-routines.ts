import type { Transaction } from "@wellkin/core/server";
import { eq, inArray } from "drizzle-orm";
import {
  exercisesIn,
  type RoutineLevel,
  routineStepsInput,
  type SentRoutineStep,
  StepKind,
} from "../routine/routine-document.ts";
import { routineToStore } from "../server/routine-writes.ts";
import { exercise, routine } from "../server/schema.ts";
import type { StepInput } from "./routine-steps.ts";

/** A routine a seed adds: a Wellkin routine when `ownerId` is null, else that user's own. */
export interface SeedRoutine {
  id: string;
  ownerId: string | null;
  name: string;
  description?: string;
  level?: RoutineLevel;
  note?: string;
  /** As a save sends them: each step adopts its exercise's stored meaning. */
  steps: readonly StepInput[];
}

/**
 * Writes `routines` straight to the module's table, as the caller's seed transaction, each created
 * at `now`, by the rules a save keeps: throws, so the seed rolls back, on one that breaks any. A
 * routine already stored under its id is left alone.
 */
export async function writeSeedRoutines(
  tx: Transaction,
  routines: readonly SeedRoutine[],
  now: Date,
): Promise<void> {
  if (routines.length === 0) return;
  const parsed = routines.map((seeded) => ({
    ...seeded,
    steps: routineStepsInput.parse(seeded.steps),
  }));
  const ids = [
    ...new Set(
      parsed.flatMap(({ steps }) => exercisesIn(steps).map(({ exerciseId }) => exerciseId)),
    ),
  ];
  const versions = new Map(
    (ids.length === 0
      ? []
      : await tx
          .select({ id: exercise.id, version: exercise.version })
          .from(exercise)
          .where(inArray(exercise.id, ids))
    ).map(({ id, version }) => [id, version]),
  );
  const current = <Step extends { exerciseId: string }>(step: Step) => ({
    ...step,
    exerciseVersion: versions.get(step.exerciseId),
  });
  const adopting = (steps: readonly SentRoutineStep[]): SentRoutineStep[] =>
    steps.map((step) => {
      if (step.kind === StepKind.Exercise) return current(step);
      if (step.kind !== StepKind.Series) return step;
      const members = step.steps.map((member) =>
        member.kind === StepKind.Exercise ? current(member) : member,
      );
      return { ...step, steps: members };
    });
  const rows = [];
  // One after another, as the reads share the seed's transaction: a handful of routines.
  for (const { id, ownerId, steps, ...rest } of parsed) {
    const definition = await routineToStore(
      { db: tx },
      ownerId,
      { ...rest, steps: adopting(steps) },
      null,
    );
    rows.push({ id, ownerId, ...definition, createdAt: now, updatedAt: now });
  }
  await tx.insert(routine).values(rows).onConflictDoNothing({ target: routine.id });
}

/** Removes routine `id` everywhere, as a deletion outside the application does. */
export async function deleteSeedRoutine(tx: Transaction, id: string, now: Date): Promise<void> {
  await tx.update(routine).set({ deletedAt: now }).where(eq(routine.id, id));
}
