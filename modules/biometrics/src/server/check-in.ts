import {
  type CapabilityContext,
  expectedVersionField,
  type Transaction,
  uuidV5,
} from "@wellkin/core/server";
import { and, asc, eq, isNotNull, isNull, or } from "drizzle-orm";
import { z } from "zod";
import type { ConfiguredMeasurement } from "../catalogue.ts";
import {
  providedCheckIns,
  providedDescriptionKey,
  providedNameKey,
} from "../provided-check-ins.ts";
import {
  descriptionOf,
  setDescription,
  type SetKind,
  setMembers,
  setName,
} from "./measurement-set.ts";
import { checkIn } from "./schema.ts";

// What the check-in capabilities share: their output and the provided check-ins. How a user's
// check-ins are found and changed is shared with tracking groups (`measurement-set.ts`).

export type CheckInRow = typeof checkIn.$inferSelect;

export const CHECK_IN: SetKind<typeof checkIn> = { table: checkIn, what: "check-in" };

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
  description: z.string().nullable().meta({
    description:
      "The user's description of it; null for none, or for a provided check-in the user has not described.",
  }),
  descriptionKey: z.string().nullable().meta({
    description:
      "UI text catalogue key of a provided check-in's default description, until the user describes it.",
  }),
  members: z
    .array(z.string())
    .meta({ description: "The ids of the measurements it records, in the user's order." }),
  version: z.number().int().meta({ description: "Pass back as `expectedVersion` to change it." }),
});
export type CheckInOutput = z.infer<typeof checkInOutput>;

export const checkInId = z.uuid().meta({ description: "The check-in's id." });
export const expectedCheckInVersion = expectedVersionField("check-in");
export const checkInName = setName;
export const checkInDescription = setDescription;
export const checkInMembers = setMembers(
  "Measurement ids in the order the check-in records them. Each must be a measurement the user can record.",
);

export function checkInFrom(row: CheckInRow): CheckInOutput {
  return {
    id: row.id,
    name: row.name,
    nameKey: row.name === null && row.provided !== null ? providedNameKey(row.provided) : null,
    description: descriptionOf(row.description),
    // Null is never described; empty is the user's choice of none, so the default stays away.
    descriptionKey:
      row.description === null && row.provided !== null
        ? providedDescriptionKey(row.provided)
        : null,
    members: row.members,
    version: row.version,
  };
}

/** The provided check-ins `userId` has never had stored, as they would be stored now. */
function unstoredProvided(
  catalogue: readonly ConfiguredMeasurement[],
  userId: string,
  stored: readonly Pick<CheckInRow, "provided">[],
  now: Date,
): CheckInRow[] {
  const had = new Set(stored.map(({ provided }) => provided));
  return providedCheckIns(catalogue).flatMap(({ provided, members }, position) =>
    had.has(provided)
      ? []
      : [
          {
            id: uuidV5(`${userId}/${provided}`, PROVIDED_NAMESPACE),
            userId,
            provided,
            name: null,
            description: null,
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
export async function liveCheckIns(
  ctx: CapabilityContext<"user">,
  catalogue: readonly ConfiguredMeasurement[],
): Promise<CheckInRow[]> {
  const rows = await ctx.db
    .select()
    .from(checkIn)
    // Deleted provided rows too: they keep their check-in from being provided again.
    .where(
      and(
        eq(checkIn.userId, ctx.userId),
        or(isNull(checkIn.deletedAt), isNotNull(checkIn.provided)),
      ),
    )
    .orderBy(asc(checkIn.position), asc(checkIn.id));
  return [
    ...rows.filter(({ deletedAt }) => deletedAt === null),
    ...unstoredProvided(catalogue, ctx.userId, rows, ctx.clock.now()),
  ].toSorted((a, b) => a.position - b.position);
}

/** Stores the provided check-ins the user has never had, so a command can change them. */
export function storeProvided(
  ctx: CapabilityContext<"user">,
  catalogue: readonly ConfiguredMeasurement[],
): Promise<void> {
  return storeProvidedFor(ctx.db, catalogue, ctx.userId, ctx.clock.now());
}

/** `storeProvided` for `userId` in `db`, at `now`; the seed stores them before a user's own. */
export async function storeProvidedFor(
  db: Transaction,
  catalogue: readonly ConfiguredMeasurement[],
  userId: string,
  now: Date,
): Promise<void> {
  const stored = await db
    .select({ provided: checkIn.provided })
    .from(checkIn)
    .where(and(eq(checkIn.userId, userId), isNotNull(checkIn.provided)));
  const missing = unstoredProvided(catalogue, userId, stored, now);
  // A concurrent command may store them first; the unique (user, provided) keeps one.
  if (missing.length > 0) await db.insert(checkIn).values(missing).onConflictDoNothing();
}
