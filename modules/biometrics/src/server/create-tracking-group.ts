import { CapabilityError, ErrorCode } from "@wellkin/core";
import {
  type CapabilityContext,
  CreateOutcome,
  defineCapability,
  outcome,
} from "@wellkin/core/server";
import { and, eq, isNull, max, sql } from "drizzle-orm";
import { z } from "zod";
import type { ConfiguredMeasure } from "../catalogue.ts";
import { trackingGroup } from "./schema.ts";
import {
  MAX_TRACKING_GROUPS,
  trackingGroupFrom,
  trackingGroupMembers,
  trackingGroupName,
  trackingGroupOutput,
  type TrackingGroupRow,
} from "./tracking-group.ts";
import { unknownMembers } from "./visible-measures.ts";

/** `modules.biometrics.createTrackingGroup`, over the catalogue as configured for this deployment. */
export function createTrackingGroup(measures: readonly ConfiguredMeasure[]) {
  const byId = new Map(measures.map((entry) => [entry.id, entry]));
  return defineCapability({
    id: "modules.biometrics.createTrackingGroup",
    kind: "command",
    description: `Create a tracking group for the user: a name and the measures in it, in order. It is listed after the user's other groups. Idempotent on the caller-made id: a retry with the same input returns the stored group (outcome \`replayed\`), different input under the same id fails with conflict. Fails with rule_violation \`unknown_measure\` on \`members.<index>\` for a measure the user cannot see, and \`too_many\` on \`id\` when the user already has ${MAX_TRACKING_GROUPS} groups.`,
    input: z.strictObject({
      id: z.uuidv7().meta({ description: "A UUIDv7 the caller makes for the new group." }),
      name: trackingGroupName,
      members: trackingGroupMembers,
    }),
    output: trackingGroupOutput,
    async handler(ctx, { id, name, members }) {
      const [existing] = await ctx.db.select().from(trackingGroup).where(eq(trackingGroup.id, id));
      if (existing) return replayOrConflict(ctx, existing, name, members);

      const violations = await unknownMembers(ctx, byId, members);
      if (violations.length > 0) {
        throw new CapabilityError(ErrorCode.RuleViolation, "A member is not a known measure", {
          violations,
        });
      }
      const [live] = await ctx.db
        .select({ count: sql<number>`count(*)::int`, last: max(trackingGroup.position) })
        .from(trackingGroup)
        .where(and(eq(trackingGroup.userId, ctx.userId), isNull(trackingGroup.deletedAt)));
      if ((live?.count ?? 0) >= MAX_TRACKING_GROUPS) {
        throw new CapabilityError(ErrorCode.RuleViolation, "Too many tracking groups", {
          violations: [{ field: "id", rule: "too_many" }],
        });
      }
      const now = ctx.clock.now();
      const [inserted] = await ctx.db
        .insert(trackingGroup)
        .values({
          id,
          userId: ctx.userId,
          name,
          members,
          position: (live?.last ?? -1) + 1,
          createdAt: now,
          updatedAt: now,
        })
        .onConflictDoNothing()
        .returning();
      if (inserted) return outcome(CreateOutcome.Created, trackingGroupFrom(inserted));
      // A concurrent call with the same id stored it first.
      const [raced] = await ctx.db.select().from(trackingGroup).where(eq(trackingGroup.id, id));
      if (!raced) throw new Error(`Tracking group ${id} conflicted on insert but cannot be found`);
      return replayOrConflict(ctx, raced, name, members);
    },
  });
}

/** A retry of the same create replays it; anything else under that id is a conflict. */
function replayOrConflict(
  ctx: CapabilityContext<"user">,
  row: TrackingGroupRow,
  name: string,
  members: readonly string[],
) {
  const same =
    row.userId === ctx.userId &&
    row.deletedAt === null &&
    row.version === 1 &&
    row.name === name &&
    row.members.length === members.length &&
    row.members.every((member, index) => member === members[index]);
  if (!same) {
    throw new CapabilityError(ErrorCode.Conflict, "A different tracking group already has this id");
  }
  return outcome(CreateOutcome.Replayed, trackingGroupFrom(row));
}
