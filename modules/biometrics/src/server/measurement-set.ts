import { CapabilityError, ErrorCode } from "@wellkin/core";
import { assertVersion, type CapabilityContext, staleVersion } from "@wellkin/core/server";
import { and, eq, isNull, max, sql } from "drizzle-orm";
import { z } from "zod";
import type { ConfiguredMeasurement } from "../catalogue.ts";
import { GROUP_DESCRIPTION_MAX_LENGTH } from "../group-description.ts";
import { assertMembers } from "./members.ts";
import { sameMembers } from "./replay.ts";
import { type MemberRule, tooMany } from "./rules.ts";
import type { checkIn, trackingGroup } from "./schema.ts";

// What check-ins and tracking groups share: each is a user's named, ordered set of measurements, kept
// in the user's order, versioned, soft-deleted and capped per user. They stay separate tables and
// capabilities, and neither reads the other: they are independent.

type SetTable = typeof checkIn | typeof trackingGroup;
type SetRow<T extends SetTable> = T["$inferSelect"];
type AnyRow = SetRow<typeof checkIn> | SetRow<typeof trackingGroup>;

/** How a capability names the set it changes, e.g. "check-in" or "tracking group". */
export interface SetKind<T extends SetTable> {
  table: T;
  what: string;
}

export const setName = z
  .string()
  .trim()
  .min(1)
  .max(100)
  .meta({ description: "1 to 100 characters; trimmed." });

export const setDescription = z
  .string()
  .trim()
  .max(GROUP_DESCRIPTION_MAX_LENGTH)
  .meta({
    description: `What it is for, in a few words. Up to ${GROUP_DESCRIPTION_MAX_LENGTH} characters; trimmed; empty for none.`,
  });

/** A stored description as output: null when it has none. */
export const descriptionOf = (stored: string | null): string | null =>
  stored === null || stored === "" ? null : stored;

/** What a create sends for a set: its description is left out when the user gave none. */
export interface CreatedSet {
  name: string;
  description: string | undefined;
  members: readonly string[];
}

/**
 * Whether `row` still holds what a create sent: unchanged since, with the same name, description
 * and members. A description left out and one sent empty both mean none, so either replays.
 */
export const holdsCreated = (row: AnyRow, sent: CreatedSet) =>
  row.deletedAt === null &&
  row.version === 1 &&
  row.name === sent.name &&
  descriptionOf(row.description) === descriptionOf(sent.description ?? null) &&
  sameMembers(row.members, sent.members);

/** A set's members: measurement ids in the user's order, each once. */
export const setMembers = (description: string) =>
  z
    .array(z.string().min(1))
    .max(100)
    .refine((members) => new Set(members).size === members.length, "A measurement is repeated")
    .meta({ description });

/**
 * The user's live set `id` at version `expected`, or `not_found`: one that does not exist, is
 * another user's or is deleted is hidden alike.
 */
async function findOwn(
  ctx: CapabilityContext<"user">,
  { table, what }: SetKind<SetTable>,
  id: string,
  expected: number,
): Promise<AnyRow> {
  const [row] = await ctx.db
    .select()
    .from(table)
    .where(and(eq(table.id, id), eq(table.userId, ctx.userId), isNull(table.deletedAt)));
  if (!row) throw new CapabilityError(ErrorCode.NotFound, `No such ${what}`, { id });
  assertVersion(what, row, expected);
  return row;
}

interface EditInput {
  id: string;
  name?: string | undefined;
  description?: string | undefined;
  members?: string[] | undefined;
  expectedVersion: number;
}

/**
 * Renames or describes the user's set `id` and/or sets its members, which must keep `rule`, as its next
 * version. Fields left out keep their value.
 */
export async function editSet(
  ctx: CapabilityContext<"user">,
  kind: SetKind<typeof checkIn>,
  input: EditInput,
  catalogue: readonly ConfiguredMeasurement[],
  rule: MemberRule,
): Promise<SetRow<typeof checkIn>>;
export async function editSet(
  ctx: CapabilityContext<"user">,
  kind: SetKind<typeof trackingGroup>,
  input: EditInput,
  catalogue: readonly ConfiguredMeasurement[],
  rule: MemberRule,
): Promise<SetRow<typeof trackingGroup>>;
export async function editSet(
  ctx: CapabilityContext<"user">,
  kind: SetKind<SetTable>,
  { id, name, description, members, expectedVersion }: EditInput,
  catalogue: readonly ConfiguredMeasurement[],
  rule: MemberRule,
): Promise<AnyRow> {
  const row = await findOwn(ctx, kind, id, expectedVersion);
  const changes: SetChanges = {};
  if (name !== undefined) changes.name = name;
  if (description !== undefined) changes.description = description;
  if (members !== undefined) {
    await assertMembers(ctx, catalogue, members, rule);
    changes.members = members;
  }
  return writeNextVersion(ctx, kind, row, changes);
}

/** Soft-deletes the user's set `id` as its final version. */
export async function deleteSet(
  ctx: CapabilityContext<"user">,
  kind: SetKind<SetTable>,
  id: string,
  expectedVersion: number,
): Promise<{ id: string; version: number }> {
  const row = await findOwn(ctx, kind, id, expectedVersion);
  const deleted = await writeNextVersion(ctx, kind, row, { deletedAt: ctx.clock.now() });
  return { id: deleted.id, version: deleted.version };
}

type SetChanges = Partial<{
  name: string;
  description: string;
  members: string[];
  deletedAt: Date;
}>;

/**
 * Writes `changes` to `row` as its next version, stamped now. Guarded on the version, so a
 * concurrent change that won the race since `row` was read fails this one with `conflict`.
 */
async function writeNextVersion(
  ctx: CapabilityContext<"user">,
  { table, what }: SetKind<SetTable>,
  row: AnyRow,
  changes: SetChanges,
): Promise<AnyRow> {
  const [updated] = await ctx.db
    .update(table)
    .set({ ...changes, version: sql`${table.version} + 1`, updatedAt: ctx.clock.now() })
    .where(and(eq(table.id, row.id), eq(table.version, row.version), isNull(table.deletedAt)))
    .returning();
  if (!updated) throw staleVersion(what, row.version + 1);
  return updated;
}

/**
 * The position a new set takes, after the user's others, or rule_violation `too_many` on `id`
 * when the user already has `limit` live ones.
 */
export async function nextPosition(
  ctx: CapabilityContext<"user">,
  { table, what }: SetKind<SetTable>,
  limit: number,
): Promise<number> {
  const [live] = await ctx.db
    .select({ count: sql<number>`count(*)::int`, last: max(table.position) })
    .from(table)
    .where(and(eq(table.userId, ctx.userId), isNull(table.deletedAt)));
  if ((live?.count ?? 0) >= limit) throw tooMany(`${what}s`);
  return (live?.last ?? -1) + 1;
}

/**
 * Moves each of the user's live sets to its place in `ids`, which must be exactly `current`'s ids
 * each once, or `conflict` (one was created or deleted since they were listed). Set-based: one
 * statement moves every set whose position changes, each a new version.
 */
export async function reorder(
  ctx: CapabilityContext<"user">,
  { table, what }: SetKind<SetTable>,
  ids: readonly string[],
  current: readonly { id: string }[],
): Promise<void> {
  const known = new Set(current.map(({ id }) => id));
  if (
    new Set(ids).size !== ids.length ||
    ids.length !== known.size ||
    ids.some((id) => !known.has(id))
  ) {
    throw new CapabilityError(ErrorCode.Conflict, `The ${what}s changed since they were listed`);
  }
  await ctx.db.execute(sql`
    UPDATE ${table}
    SET position = wanted.position - 1, version = ${table.version} + 1,
        updated_at = ${ctx.clock.now().toISOString()}
    FROM unnest(${`{${ids.join(",")}}`}::uuid[]) WITH ORDINALITY AS wanted(id, position)
    WHERE ${table.id} = wanted.id AND ${table.userId} = ${ctx.userId}
      AND ${table.deletedAt} IS NULL AND ${table.position} <> wanted.position - 1
  `);
}
