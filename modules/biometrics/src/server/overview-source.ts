import type { CapabilityContext } from "@wellkin/core/server";
import { and, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { overviewSource, trackingGroup } from "./schema.ts";

// What the Overview-source capabilities share: their output and how the user's choice is read.

export const overviewSourceOutput = z.object({
  trackingGroup: z.string().nullable().meta({
    description:
      "The id of the tracking group whose measurements Overview shows; null for the measurements the user recorded most recently.",
  }),
});
export type OverviewSourceOutput = z.infer<typeof overviewSourceOutput>;

/** The user's Overview source; a tracking group since deleted reads as null. */
export async function currentOverviewSource(
  ctx: CapabilityContext<"user">,
): Promise<OverviewSourceOutput> {
  const [row] = await ctx.db
    .select({ trackingGroup: trackingGroup.id })
    .from(overviewSource)
    .innerJoin(
      trackingGroup,
      and(
        eq(trackingGroup.id, overviewSource.trackingGroupId),
        eq(trackingGroup.userId, overviewSource.userId),
        isNull(trackingGroup.deletedAt),
      ),
    )
    .where(eq(overviewSource.userId, ctx.userId));
  return { trackingGroup: row?.trackingGroup ?? null };
}
