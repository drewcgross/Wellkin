import { CapabilityError, ErrorCode } from "@wellkin/core";
import { defineCapability } from "@wellkin/core/server";
import { z } from "zod";
import { overviewSource } from "./schema.ts";
import { currentOverviewSource, overviewSourceOutput } from "./overview-source.ts";
import { liveTrackingGroups } from "./tracking-group.ts";

/** `modules.biometrics.setOverviewSource`. */
export const setOverviewSource = defineCapability({
  id: "modules.biometrics.setOverviewSource",
  kind: "command",
  description:
    "Choose which measurements the user sees on Overview: those in one of their tracking groups, or, with `trackingGroup` null, the measurements they recorded most recently. It changes only what Overview shows; tracking groups and readings are unchanged. The last choice made wins: there is no expectedVersion, since a display choice has nothing for a concurrent change to break. Returns the choice as stored. Fails with not_found when `trackingGroup` is not one of the user's tracking groups, or it was deleted.",
  input: z.strictObject({
    trackingGroup: z.uuid().nullable().meta({
      description:
        "The id of the tracking group whose measurements to show; null for the most recently recorded.",
    }),
  }),
  output: overviewSourceOutput,
  async handler(ctx, { trackingGroup }) {
    if (trackingGroup !== null) {
      const groups = await liveTrackingGroups(ctx);
      if (!groups.some(({ id }) => id === trackingGroup)) {
        throw new CapabilityError(ErrorCode.NotFound, "No such tracking group", {
          id: trackingGroup,
        });
      }
    }
    const now = ctx.clock.now();
    await ctx.db
      .insert(overviewSource)
      .values({
        id: ctx.ids.next(),
        userId: ctx.userId,
        trackingGroupId: trackingGroup,
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: overviewSource.userId,
        set: { trackingGroupId: trackingGroup, updatedAt: now },
      });
    return currentOverviewSource(ctx);
  },
});
