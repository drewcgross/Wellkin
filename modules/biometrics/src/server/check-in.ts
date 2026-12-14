import { CapabilityError, ErrorCode } from "@wellkin/core";
import {
  assertVersion,
  type CapabilityContext,
  expectedVersionField,
  staleVersion,
  uuidV5,
} from "@wellkin/core/server";
import { and, asc, eq, isNull, sql } from "drizzle-orm";
import { z } from "zod";
import type { MeasureId } from "../catalogue.ts";
import { checkIn, ProvidedCheckIn } from "./schema.ts";

// What the check-in capabilities share: their output, the provided check-ins, and how a user's
// check-ins are found and changed.

export type CheckInRow = typeof checkIn.$inferSelect;

/**
 * The check-ins every user starts with, in order, and what each starts with (requirements §6:
 * decided in UX). Changing this changes them for users who have not yet changed any check-in.
 */
const PROVIDED: readonly { provided: ProvidedCheckIn; members: readonly MeasureId[] }[] = [
  { provided: ProvidedCheckIn.Daily, members: ["weight"] },
  { provided: ProvidedCheckIn.Weekly, members: ["weight", "body-fat", "waist"] },
  { provided: ProvidedCheckIn.Recovery, members: [] },
];

/** Names a user's provided check-ins, so each has one id before and after it is stored. */
const PROVIDED_NAMESPACE = "0b1d3c52-4f0a-4f5e-9d61-3a7c2a9e8b10";

export const checkInOutput = z.object({
  id: z.string(),
  name: z
    .string()
    .nullable()
    .meta({ description: "The user's name for it; null for a provided check-in not renamed." }),
  nameKey: z.string().nullable().meta({
    description: "UI text catalogue key of a provided check-in's name, until the user renames it.",
  }),
  members: z
    .array(z.string())
    .meta({ description: "The ids of the measures it records, in the user's order." }),
  version: z.number().int().meta({ description: "Pass back as `expectedVersion` to change it." }),
});
export type CheckInOutput = z.infer<typeof checkInOutput>;

export const checkInId = z.uuid().meta({ description: "The check-in's id." });
export const expectedCheckInVersion = expectedVersionField("check-in");
export const checkInName = z
  .string()
  .trim()
  .min(1)
  .max(100)
  .meta({ description: "1 to 100 characters; trimmed." });
export const checkInMembers = z
  .array(z.string().min(1))
  .max(100)
  .refine((members) => new Set(members).size === members.length, "A measure is repeated")
  .meta({
    description:
      "Measure ids in the order the check-in records them. Each must be a measure the user can record.",
  });

export function checkInFrom(row: CheckInRow): CheckInOutput {
  return {
    id: row.id,
    name: row.name,
    nameKey:
      row.name === null && row.provided !== null
        ? `modules.biometrics.checkIn.${row.provided}`
        : null,
    members: row.members,
    version: row.version,
  };
}

/** The provided check-ins `userId` has never had stored, as they would be stored now. */
function unstoredProvided(
  userId: string,
  stored: readonly Pick<CheckInRow, "provided">[],
  now: Date,
): CheckInRow[] {
  const had = new Set(stored.map(({ provided }) => provided));
  return PROVIDED.flatMap(({ provided, members }, position) =>
    had.has(provided)
      ? []
      : [
          {
            id: uuidV5(`${userId}/${provided}`, PROVIDED_NAMESPACE),
            userId,
            provided,
            name: null,
            members: [...members],
            position,
            version: 1,
            createdAt: now,
            updatedAt: now,
            deletedAt: null,
          },
        ],
  );
}

/**
 * The user's live check-ins in their order. Listing is a query, so it cannot store anything:
 * provided check-ins the user has never had stored are listed as they would be, under the ids
 * they will be stored with. Every check-in command stores them first (`storeProvided`), so a
 * provided check-in is created once and, once deleted, its row keeps it from being provided again.
 */
export async function liveCheckIns(ctx: CapabilityContext<"user">): Promise<CheckInRow[]> {
  const rows = await ctx.db
    .select()
    .from(checkIn)
    .where(eq(checkIn.userId, ctx.userId))
    .orderBy(asc(checkIn.position), asc(checkIn.id));
  return [
    ...rows.filter(({ deletedAt }) => deletedAt === null),
    ...unstoredProvided(ctx.userId, rows, ctx.clock.now()),
  ].toSorted((a, b) => a.position - b.position);
}

/** Stores the provided check-ins the user has never had, so a command can change them. */
export async function storeProvided(ctx: CapabilityContext<"user">): Promise<void> {
  const stored = await ctx.db
    .select({ provided: checkIn.provided })
    .from(checkIn)
    .where(eq(checkIn.userId, ctx.userId));
  const missing = unstoredProvided(ctx.userId, stored, ctx.clock.now());
  // A concurrent command may store them first; the unique (user, provided) keeps one.
  if (missing.length > 0) await ctx.db.insert(checkIn).values(missing).onConflictDoNothing();
}

/**
 * The user's live check-in `id`, or `not_found`: one that does not exist, is another user's or
 * is deleted is hidden alike. Call `storeProvided` first.
 */
export async function findOwnCheckIn(
  ctx: CapabilityContext<"user">,
  id: string,
  expected: number,
): Promise<CheckInRow> {
  const [row] = await ctx.db
    .select()
    .from(checkIn)
    .where(and(eq(checkIn.id, id), eq(checkIn.userId, ctx.userId), isNull(checkIn.deletedAt)));
  if (!row) throw new CapabilityError(ErrorCode.NotFound, "No such check-in", { id });
  assertVersion("check-in", row, expected);
  return row;
}

export type CheckInChanges = Partial<Pick<CheckInRow, "name" | "members" | "deletedAt">>;

/**
 * Writes `changes` to `row` as its next version, stamped now. Guarded on the version, so a
 * concurrent change that won the race since `row` was read fails this one with `conflict`.
 */
export async function writeNextCheckInVersion(
  ctx: CapabilityContext<"user">,
  row: CheckInRow,
  changes: CheckInChanges,
): Promise<CheckInRow> {
  const [updated] = await ctx.db
    .update(checkIn)
    .set({ ...changes, version: sql`${checkIn.version} + 1`, updatedAt: ctx.clock.now() })
    .where(and(eq(checkIn.id, row.id), eq(checkIn.version, row.version), isNull(checkIn.deletedAt)))
    .returning();
  if (!updated) throw staleVersion("check-in", row.version + 1);
  return updated;
}
