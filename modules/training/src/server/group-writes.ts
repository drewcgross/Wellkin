import { CapabilityError, ErrorCode } from "@wellkin/core";
import { assertVersion, type CapabilityContext, staleVersion } from "@wellkin/core/server";
import { and, eq, inArray, isNull, ne, sql } from "drizzle-orm";
import type { z } from "zod";
import { type groupFields, MAX_ROUTINE_GROUPS } from "../routine/group-input.ts";
import { RoutineRule } from "../routine/routine-rules.ts";
import { NAME_TAKEN } from "../vocabulary/administered-vocabularies.ts";
import { routine, routineGroup, type RoutineGroupRow, SYSTEM_NAME_INDEX } from "./schema.ts";

// How administrators' capabilities write Wellkin's groups of routines. Each save replaces the
// whole group.

type Admin = CapabilityContext<"global">;

/** A whole group as a save sends it. */
export type SentGroup = z.output<z.ZodObject<typeof groupFields>>;

/** A group as it is stored. */
type GroupDefinition = Pick<RoutineGroupRow, "name" | "description" | "level" | "routineIds">;

const refuse = (violations: readonly { field: string; rule: string }[]) =>
  new CapabilityError(ErrorCode.RuleViolation, "The group breaks a rule", { violations });

/** Wellkin's group `id`, retired or not, or `not_found`. */
export async function findSystemGroup(ctx: Admin, id: string): Promise<RoutineGroupRow> {
  const [row] = await ctx.db
    .select()
    .from(routineGroup)
    .where(and(eq(routineGroup.id, id), isNull(routineGroup.ownerId)));
  if (!row) throw new CapabilityError(ErrorCode.NotFound, "No such routine group", { id });
  return row;
}

async function isNameTaken(ctx: Admin, name: string, except: string | undefined): Promise<boolean> {
  const [taken] = await ctx.db
    .select({ id: routineGroup.id })
    .from(routineGroup)
    .where(
      and(
        isNull(routineGroup.ownerId),
        sql`lower(${routineGroup.name}) = lower(${name})`,
        except === undefined ? undefined : ne(routineGroup.id, except),
      ),
    )
    .limit(1);
  return taken !== undefined;
}

/** Whether a write failed because another system group has its name. */
function isNameIndexBroken(error: unknown): boolean {
  const cause: unknown = error instanceof Error ? error.cause : undefined;
  return (
    typeof cause === "object" &&
    cause !== null &&
    "constraint" in cause &&
    cause.constraint === SYSTEM_NAME_INDEX
  );
}

/** What keeps a routine of `ids` out of a group whose routines were `already`. */
async function routineViolations(ctx: Admin, ids: readonly string[], already: readonly string[]) {
  const rows = await ctx.db
    .select({ id: routine.id, retiredAt: routine.retiredAt })
    .from(routine)
    .where(and(inArray(routine.id, [...ids]), isNull(routine.ownerId), isNull(routine.deletedAt)));
  const found = new Map(rows.map((row) => [row.id, row]));
  return ids.flatMap((id): { field: string; rule: string }[] => {
    const row = found.get(id);
    const field = `routines.${id}`;
    if (!row) return [{ field, rule: RoutineRule.Unknown }];
    // One retired since it was added keeps its place; no other may be added.
    return row.retiredAt !== null && !already.includes(id)
      ? [{ field, rule: RoutineRule.Retired }]
      : [];
  });
}

const definitionOf = (sent: SentGroup): GroupDefinition => ({
  name: sent.name ?? "",
  description: sent.description ?? null,
  level: sent.level ?? null,
  routineIds: sent.routines,
});

/**
 * What to store for `sent`, replacing `stored`, or null for a new group. Fails with
 * rule_violation on every rule it breaks.
 */
export async function groupToStore(
  ctx: Admin,
  sent: SentGroup,
  stored: RoutineGroupRow | null,
): Promise<GroupDefinition> {
  const nameRule =
    sent.name === undefined
      ? RoutineRule.Required
      : (await isNameTaken(ctx, sent.name, stored?.id))
        ? NAME_TAKEN
        : undefined;
  const violations = [
    ...(nameRule ? [{ field: "name", rule: nameRule }] : []),
    ...(await routineViolations(ctx, sent.routines, stored?.routineIds ?? [])),
  ];
  if (violations.length > 0) throw refuse(violations);
  return definitionOf(sent);
}

/** The group an earlier try of the same create stored under `id`, or `conflict` if it differs. */
export async function groupOfEarlierTry(
  ctx: Admin,
  id: string,
  sent: SentGroup,
): Promise<RoutineGroupRow | undefined> {
  const [existing] = await ctx.db.select().from(routineGroup).where(eq(routineGroup.id, id));
  if (!existing) return undefined;
  if (existing.ownerId !== null) {
    throw new CapabilityError(ErrorCode.NotFound, "No such routine group", { id });
  }
  const asked = definitionOf(sent);
  const isSame =
    existing.name === asked.name &&
    existing.description === asked.description &&
    existing.level === asked.level &&
    existing.routineIds.join() === asked.routineIds.join();
  if (!isSame) {
    throw new CapabilityError(ErrorCode.Conflict, "A different group already has this id");
  }
  return existing;
}

/** Stores a new group `id`, or fails with rule_violation `too_many` when there may be no more. */
export async function insertGroup(
  ctx: Admin,
  id: string,
  definition: GroupDefinition,
): Promise<RoutineGroupRow> {
  const [stored] = await ctx.db
    .select({ count: sql<number>`count(*)::int` })
    .from(routineGroup)
    .where(isNull(routineGroup.ownerId));
  if ((stored?.count ?? 0) >= MAX_ROUTINE_GROUPS) {
    throw refuse([{ field: "id", rule: RoutineRule.TooMany }]);
  }
  const now = ctx.clock.now();
  const [inserted] = await ctx.db
    .insert(routineGroup)
    .values({ id, ownerId: null, ...definition, createdAt: now, updatedAt: now })
    .onConflictDoNothing()
    .returning();
  if (!inserted) {
    // A concurrent call with the same id or name stored it first.
    throw new CapabilityError(ErrorCode.Conflict, "A group was just created with this id or name");
  }
  return inserted;
}

/** Changes `stored` as `change` says, bumping its version; `conflict` if it changed since read. */
async function changeGroup(
  ctx: Admin,
  stored: RoutineGroupRow,
  change: Partial<GroupDefinition> & { retiredAt?: Date | null },
): Promise<RoutineGroupRow> {
  const [updated] = await ctx.db
    .update(routineGroup)
    .set({
      ...change,
      version: sql`${routineGroup.version} + 1`,
      updatedAt: ctx.clock.now(),
    })
    .where(and(eq(routineGroup.id, stored.id), eq(routineGroup.version, stored.version)))
    .returning()
    .catch((error: unknown) => {
      // A concurrent save took the name after it was found free.
      throw isNameIndexBroken(error) ? refuse([{ field: "name", rule: NAME_TAKEN }]) : error;
    });
  if (!updated) throw staleVersion("routine group", stored.version + 1);
  return updated;
}

/** Replaces `stored`, if it is at `expectedVersion`, with `sent`. */
export async function replaceGroup(
  ctx: Admin,
  stored: RoutineGroupRow,
  expectedVersion: number,
  sent: SentGroup,
): Promise<RoutineGroupRow> {
  assertVersion("routine group", stored, expectedVersion);
  return changeGroup(ctx, stored, await groupToStore(ctx, sent, stored));
}

/** Sets or clears `stored`'s retirement, if it is at `expectedVersion`; one already so is left. */
export async function setGroupRetired(
  ctx: Admin,
  stored: RoutineGroupRow,
  expectedVersion: number,
  retired: boolean,
): Promise<RoutineGroupRow> {
  assertVersion("routine group", stored, expectedVersion);
  if ((stored.retiredAt !== null) === retired) return stored;
  return changeGroup(ctx, stored, { retiredAt: retired ? ctx.clock.now() : null });
}
