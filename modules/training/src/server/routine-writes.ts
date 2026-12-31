import { CapabilityError, ErrorCode } from "@wellkin/core";
import { type CapabilityContext, staleVersion } from "@wellkin/core/server";
import { and, eq, inArray, isNull, sql } from "drizzle-orm";
import { withMeanings } from "../routine/adopted-meaning.ts";
import {
  type AdoptedMeaning,
  exercisesIn,
  MAX_PRIVATE_ROUTINES,
  type RoutineStep,
  type SentRoutineStep,
} from "../routine/routine-document.ts";
import type { RoutineInput } from "../routine/routine-input.ts";
import { RoutineRule, type RoutineViolation, stepViolations } from "../routine/routine-rules.ts";
import { meaningOf } from "./exercise-reads.ts";
import { exercise, routine, type RoutineRow } from "./schema.ts";

// How Training's capabilities write routines: a user only their own private ones, and only with
// steps that keep every rule. Each save replaces the whole document.

type User = CapabilityContext<"user">;
/** A user-scoped or a global (administrator) capability's context: a write needs only its transaction. */
type EitherScope = CapabilityContext;

type Reads = Pick<EitherScope, "db">;

/** How many Wellkin routines there may be, retired ones included, so the catalogue stays unpaged. */
export const MAX_SYSTEM_ROUTINES = 2000;

/** A routine as it is stored. */
type RoutineDefinition = Pick<
  RoutineRow,
  "name" | "description" | "level" | "note" | "steps" | "exerciseIds"
>;

/** What `row` holds that an edit replaces and a copy starts with. */
export const definitionOfRoutine = (row: RoutineRow): RoutineDefinition => ({
  name: row.name,
  description: row.description,
  level: row.level,
  note: row.note,
  steps: row.steps,
  exerciseIds: row.exerciseIds,
});

const refuse = (violations: readonly { field: string; rule: string }[]) =>
  new CapabilityError(ErrorCode.RuleViolation, "The routine breaks a rule", { violations });

/** The user's own routine `id`, retired or not, or `not_found`. */
export async function findOwnRoutine(ctx: User, id: string): Promise<RoutineRow> {
  const [row] = await ctx.db
    .select()
    .from(routine)
    .where(and(eq(routine.id, id), eq(routine.ownerId, ctx.userId), isNull(routine.deletedAt)));
  if (!row) throw new CapabilityError(ErrorCode.NotFound, "No such private routine", { id });
  return row;
}

/** Wellkin's routine `id`, retired or not, or `not_found`: a private one is hidden alike. */
export async function findSystemRoutine(ctx: EitherScope, id: string): Promise<RoutineRow> {
  const [row] = await ctx.db
    .select()
    .from(routine)
    .where(and(eq(routine.id, id), isNull(routine.ownerId), isNull(routine.deletedAt)));
  if (!row) throw new CapabilityError(ErrorCode.NotFound, "No such system routine", { id });
  return row;
}

/** Fails with rule_violation `too_many` when `owner` (null: Wellkin) may have no more routines. */
export async function assertRoomForRoutine(ctx: EitherScope, owner: string | null): Promise<void> {
  const [owned] = await ctx.db
    .select({ count: sql<number>`count(*)::int` })
    .from(routine)
    .where(owner === null ? isNull(routine.ownerId) : eq(routine.ownerId, owner));
  const most = owner === null ? MAX_SYSTEM_ROUTINES : MAX_PRIVATE_ROUTINES;
  if ((owned?.count ?? 0) >= most) throw refuse([{ field: "id", rule: RoutineRule.TooMany }]);
}

interface Resolved {
  meanings: ReadonlyMap<string, AdoptedMeaning>;
  violations: readonly RoutineViolation[];
}

/**
 * The meaning each sent exercise step has: the one it was saved with, or its exercise's current
 * one when the step is new, changes its exercise or sends a version (ADR 0015). A new step copied
 * from a saved one counts as that one, whose meaning is read here, never sent. Fails with
 * `conflict` when that version is no longer the exercise's. `owner` null: a Wellkin routine, which
 * uses system exercises only.
 */
async function adoptedMeanings(
  ctx: Reads,
  owner: string | null,
  sent: readonly SentRoutineStep[],
  stored: readonly RoutineStep[],
): Promise<Resolved> {
  const kept = new Map(exercisesIn(stored).map((step) => [step.id, step]));
  const used = exercisesIn(sent);
  /** The saved step `step` is, or was copied from, while it has the same exercise. */
  const savedAs = ({ id, copiedFrom, exerciseId }: (typeof used)[number]) => {
    const saved = kept.get(id) ?? (copiedFrom === undefined ? undefined : kept.get(copiedFrom));
    return saved?.exerciseId === exerciseId ? saved : undefined;
  };
  const adopting = used.filter(
    (step) => step.exerciseVersion !== undefined || savedAs(step) === undefined,
  );
  const ids = [...new Set(adopting.map(({ exerciseId }) => exerciseId))];
  const rows =
    ids.length === 0
      ? []
      : await ctx.db
          .select()
          .from(exercise)
          .where(and(inArray(exercise.id, ids), isNull(exercise.deletedAt)));
  const usable = new Map(
    rows.filter(({ ownerId }) => ownerId === null || ownerId === owner).map((row) => [row.id, row]),
  );
  const meanings = new Map(
    used.flatMap((step) => {
      const saved = savedAs(step);
      return saved ? [[step.id, saved.meaning] as const] : [];
    }),
  );
  const violations: RoutineViolation[] = [];
  for (const step of adopting) {
    const row = usable.get(step.exerciseId);
    const add = (field: string, rule: RoutineRule) =>
      violations.push({ field: `${step.id}.${field}`, rule });
    if (!row) add("exerciseId", RoutineRule.Unknown);
    else if (step.exerciseVersion === undefined) add("exerciseVersion", RoutineRule.Required);
    else if (row.version !== step.exerciseVersion) {
      throw new CapabilityError(ErrorCode.Conflict, "An exercise changed since its version", {
        exerciseId: row.id,
        currentVersion: row.version,
      });
    } else {
      // A step already using a retired exercise may adopt its current meaning; no other may add it.
      if (row.retiredAt !== null && savedAs(step) === undefined)
        add("exerciseId", RoutineRule.Retired);
      meanings.set(step.id, meaningOf(row));
    }
  }
  return { meanings, violations };
}

/**
 * What to store for `sent`, `owner`'s (null: Wellkin's). `stored` is the routine as it is, whose
 * steps keep the meaning they adopted. Fails with rule_violation on every rule it breaks, or with
 * `conflict` on an exercise that changed since the author saw it.
 */
export async function routineToStore(
  ctx: Reads,
  owner: string | null,
  sent: RoutineInput,
  stored: RoutineRow | null,
): Promise<RoutineDefinition> {
  const sentSteps = sent.steps ?? [];
  const { meanings, violations } = await adoptedMeanings(
    ctx,
    owner,
    sentSteps,
    stored?.steps ?? [],
  );
  const steps = withMeanings(sentSteps, ({ id }) => meanings.get(id));
  const refused = new Set(violations.map(({ field }) => field.split(".")[0]));
  const setsRefused = new Set(
    exercisesIn(steps).flatMap((step) =>
      refused.has(step.id) && "sets" in step ? step.sets.map(({ id }) => id) : [],
    ),
  );
  const broken = [
    ...(sent.name === undefined ? [{ field: "name", rule: RoutineRule.Required }] : []),
    ...violations,
    // Without its exercise, nothing can be said of a step's targets.
    ...stepViolations(steps).filter(({ field }) => {
      const id = field.split(".")[0] ?? "";
      return !refused.has(id) && !setsRefused.has(id);
    }),
  ];
  if (broken.length > 0) throw refuse(broken);
  return {
    name: sent.name ?? "",
    description: sent.description ?? null,
    level: sent.level ?? null,
    note: sent.note ?? null,
    steps,
    exerciseIds: [...new Set(exercisesIn(steps).map(({ exerciseId }) => exerciseId))],
  };
}

/**
 * The routine an earlier try of the same create stored under `id`, or undefined. It must be
 * `owner`'s, else `not_found`, and `matches` this try, else `conflict`.
 */
export async function routineOfEarlierTry(
  ctx: EitherScope,
  id: string,
  owner: string | null,
  matches: (row: RoutineRow) => boolean,
): Promise<RoutineRow | undefined> {
  const [existing] = await ctx.db.select().from(routine).where(eq(routine.id, id));
  if (!existing) return undefined;
  if (existing.ownerId !== owner || existing.deletedAt !== null) {
    throw new CapabilityError(ErrorCode.NotFound, "No such routine", { id });
  }
  if (!matches(existing)) {
    throw new CapabilityError(ErrorCode.Conflict, "A different routine already has this id");
  }
  return existing;
}

/** Stores a new routine `id`, `owner`'s (null: Wellkin's). */
export async function insertRoutine(
  ctx: EitherScope,
  id: string,
  owner: string | null,
  definition: RoutineDefinition,
): Promise<RoutineRow> {
  const now = ctx.clock.now();
  const [inserted] = await ctx.db
    .insert(routine)
    .values({ id, ownerId: owner, ...definition, createdAt: now, updatedAt: now })
    .onConflictDoNothing()
    .returning();
  if (!inserted) {
    // A concurrent call with the same id stored it first.
    throw new CapabilityError(ErrorCode.Conflict, "A routine was just created with this id");
  }
  return inserted;
}

/** Replaces `stored` with `definition`, bumping its version; `conflict` if it changed since read. */
export async function replaceRoutine(
  ctx: EitherScope,
  stored: RoutineRow,
  definition: RoutineDefinition,
): Promise<RoutineRow> {
  const [updated] = await ctx.db
    .update(routine)
    .set({ ...definition, version: sql`${routine.version} + 1`, updatedAt: ctx.clock.now() })
    .where(and(eq(routine.id, stored.id), eq(routine.version, stored.version)))
    .returning();
  if (!updated) throw staleVersion("routine", stored.version + 1);
  return updated;
}
