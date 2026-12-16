import { type CapabilityContext, expectedVersionField } from "@wellkin/core/server";
import { and, asc, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import {
  descriptionOf,
  setDescription,
  type SetKind,
  setMembers,
  setName,
} from "./measurement-set.ts";
import { trackingGroup } from "./schema.ts";

// What the tracking-group capabilities share: their output. How a user's tracking groups are
// found and changed is shared with check-ins (`measurement-set.ts`), but nothing here touches
// check-ins: the two are independent.

export type TrackingGroupRow = typeof trackingGroup.$inferSelect;

export const TRACKING_GROUP: SetKind<typeof trackingGroup> = {
  table: trackingGroup,
  what: "tracking group",
};

export const trackingGroupOutput = z.object({
  id: z.string(),
  name: z.string().meta({ description: "The user's name for the tracking group." }),
  description: z
    .string()
    .nullable()
    .meta({ description: "The user's description of the tracking group; null for none." }),
  members: z.array(z.string()).meta({
    description: "The ids of the measurements in the tracking group, in the user's order.",
  }),
  version: z.number().int().meta({ description: "Pass back as `expectedVersion` to change it." }),
});
export type TrackingGroupOutput = z.infer<typeof trackingGroupOutput>;

export const trackingGroupId = z.uuid().meta({ description: "The tracking group's id." });
export const expectedTrackingGroupVersion = expectedVersionField("tracking group");
export const trackingGroupName = setName;
export const trackingGroupDescription = setDescription;
export const trackingGroupMembers = setMembers(
  "Measurement ids in the user's order. Each must be a measurement the user can see, derived ones included.",
);

export function trackingGroupFrom(row: TrackingGroupRow): TrackingGroupOutput {
  return {
    id: row.id,
    name: row.name,
    description: descriptionOf(row.description),
    members: row.members,
    version: row.version,
  };
}

/** The user's live tracking groups in their order. At most `MAX_TRACKING_GROUPS`. */
export async function liveTrackingGroups(
  ctx: CapabilityContext<"user">,
): Promise<TrackingGroupRow[]> {
  return ctx.db
    .select()
    .from(trackingGroup)
    .where(and(eq(trackingGroup.userId, ctx.userId), isNull(trackingGroup.deletedAt)))
    .orderBy(asc(trackingGroup.position), asc(trackingGroup.id));
}
