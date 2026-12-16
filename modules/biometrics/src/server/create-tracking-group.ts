import {
  type CapabilityContext,
  CreateOutcome,
  defineCapability,
  outcome,
} from "@wellkin/core/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import type { ConfiguredMeasurement } from "../catalogue.ts";
import { MAX_TRACKING_GROUPS, TOO_MANY } from "../limits.ts";
import { type CreatedSet, holdsCreated, nextPosition } from "./measurement-set.ts";
import { assertMembers } from "./members.ts";
import { replayOrConflict } from "./replay.ts";
import { MemberRule } from "./rules.ts";
import { trackingGroup } from "./schema.ts";
import {
  TRACKING_GROUP,
  trackingGroupDescription,
  trackingGroupFrom,
  trackingGroupMembers,
  trackingGroupName,
  trackingGroupOutput,
  type TrackingGroupRow,
} from "./tracking-group.ts";

/** `modules.biometrics.createTrackingGroup`, over the catalogue as configured for this deployment. */
export function createTrackingGroup(measurements: readonly ConfiguredMeasurement[]) {
  return defineCapability({
    id: "modules.biometrics.createTrackingGroup",
    kind: "command",
    description: `Create a tracking group for the user: a name, an optional description and the measurements in it, in order. It is listed after the user's other tracking groups. Idempotent on its id: a retry with the same input returns the stored tracking group (outcome \`replayed\`), different input under the same id fails with conflict, and an id another user's tracking group has fails with not_found. Fails with rule_violation \`${MemberRule.UnknownMeasurement}\` on \`members.<index>\` for a measurement the user cannot see, and \`${TOO_MANY}\` on \`id\` when the user already has ${MAX_TRACKING_GROUPS} tracking groups.`,
    input: z.strictObject({
      id: z.uuidv7().meta({ description: "A UUIDv7 the client makes for the new tracking group." }),
      name: trackingGroupName,
      description: trackingGroupDescription.optional(),
      members: trackingGroupMembers,
    }),
    output: trackingGroupOutput,
    async handler(ctx, { id, name, description, members }) {
      const [existing] = await ctx.db.select().from(trackingGroup).where(eq(trackingGroup.id, id));
      if (existing) return replayed(ctx, existing, { name, description, members });

      await assertMembers(ctx, measurements, members, MemberRule.UnknownMeasurement);
      const position = await nextPosition(ctx, TRACKING_GROUP, MAX_TRACKING_GROUPS);
      const now = ctx.clock.now();
      const [inserted] = await ctx.db
        .insert(trackingGroup)
        .values({
          id,
          userId: ctx.userId,
          name,
          // Left out, the description was never given: null, unlike an empty one the user chose.
          description: description ?? null,
          members,
          position,
          createdAt: now,
          updatedAt: now,
        })
        .onConflictDoNothing()
        .returning();
      if (inserted) return outcome(CreateOutcome.Created, trackingGroupFrom(inserted));
      // A concurrent call with the same id stored it first.
      const [raced] = await ctx.db.select().from(trackingGroup).where(eq(trackingGroup.id, id));
      if (!raced) throw new Error(`Tracking group ${id} conflicted on insert but cannot be found`);
      return replayed(ctx, raced, { name, description, members });
    },
  });
}

function replayed(ctx: CapabilityContext<"user">, row: TrackingGroupRow, sent: CreatedSet) {
  return replayOrConflict(
    ctx,
    { ownerId: row.userId, what: TRACKING_GROUP.what },
    () => holdsCreated(row, sent),
    () => trackingGroupFrom(row),
  );
}
