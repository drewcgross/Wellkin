import { CapabilityError, ErrorCode } from "@wellkin/core";
import {
  assertVersion,
  type CapabilityContext,
  expectedVersionField,
  staleVersion,
} from "@wellkin/core/server";
import { and, asc, eq, isNull, sql } from "drizzle-orm";
import { z } from "zod";
import { trackingGroup } from "./schema.ts";

// What the tracking-group capabilities share: their output, and how a user's groups are found
// and changed. Nothing here touches check-ins: the two are independent (spec #51, BIO-014).

export type TrackingGroupRow = typeof trackingGroup.$inferSelect;

/** A user has at most this many tracking groups, so listing them needs no paging. */
export const MAX_TRACKING_GROUPS = 50;

export const trackingGroupOutput = z.object({
  id: z.string(),
  name: z.string().meta({ description: "The user's name for the group." }),
  members: z
    .array(z.string())
    .meta({ description: "The ids of the measures in the group, in the user's order." }),
  version: z.number().int().meta({ description: "Pass back as `expectedVersion` to change it." }),
});
export type TrackingGroupOutput = z.infer<typeof trackingGroupOutput>;

export const trackingGroupId = z.uuid().meta({ description: "The tracking group's id." });
export const expectedTrackingGroupVersion = expectedVersionField("tracking group");
export const trackingGroupName = z
  .string()
  .trim()
  .min(1)
  .max(100)
  .meta({ description: "1 to 100 characters; trimmed." });
export const trackingGroupMembers = z
  .array(z.string().min(1))
  .max(100)
  .refine((members) => new Set(members).size === members.length, "A measure is repeated")
  .meta({
    description:
      "Measure ids in the user's order. Each must be a measure the user can see, derived ones included.",
  });

export function trackingGroupFrom(row: TrackingGroupRow): TrackingGroupOutput {
  return { id: row.id, name: row.name, members: row.members, version: row.version };
}

/** The user's live tracking groups in their order. */
export async function liveTrackingGroups(
  ctx: CapabilityContext<"user">,
): Promise<TrackingGroupRow[]> {
  return ctx.db
    .select()
    .from(trackingGroup)
    .where(and(eq(trackingGroup.userId, ctx.userId), isNull(trackingGroup.deletedAt)))
    .orderBy(asc(trackingGroup.position), asc(trackingGroup.id));
}

/**
 * The user's live tracking group `id` at version `expected`, or `not_found`: one that does not
 * exist, is another user's or is deleted is hidden alike.
 */
export async function findOwnTrackingGroup(
  ctx: CapabilityContext<"user">,
  id: string,
  expected: number,
): Promise<TrackingGroupRow> {
  const [row] = await ctx.db
    .select()
    .from(trackingGroup)
    .where(
      and(
        eq(trackingGroup.id, id),
        eq(trackingGroup.userId, ctx.userId),
        isNull(trackingGroup.deletedAt),
      ),
    );
  if (!row) throw new CapabilityError(ErrorCode.NotFound, "No such tracking group", { id });
  assertVersion("tracking group", row, expected);
  return row;
}

export type TrackingGroupChanges = Partial<
  Pick<TrackingGroupRow, "name" | "members" | "deletedAt">
>;

/**
 * Writes `changes` to `row` as its next version, stamped now. Guarded on the version, so a
 * concurrent change that won the race since `row` was read fails this one with `conflict`.
 */
export async function writeNextTrackingGroupVersion(
  ctx: CapabilityContext<"user">,
  row: TrackingGroupRow,
  changes: TrackingGroupChanges,
): Promise<TrackingGroupRow> {
  const [updated] = await ctx.db
    .update(trackingGroup)
    .set({ ...changes, version: sql`${trackingGroup.version} + 1`, updatedAt: ctx.clock.now() })
    .where(
      and(
        eq(trackingGroup.id, row.id),
        eq(trackingGroup.version, row.version),
        isNull(trackingGroup.deletedAt),
      ),
    )
    .returning();
  if (!updated) throw staleVersion("tracking group", row.version + 1);
  return updated;
}
