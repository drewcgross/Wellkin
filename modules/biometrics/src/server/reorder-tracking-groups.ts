import { CapabilityError, ErrorCode } from "@wellkin/core";
import { defineCapability } from "@wellkin/core/server";
import { sql } from "drizzle-orm";
import { z } from "zod";
import { trackingGroup } from "./schema.ts";
import {
  liveTrackingGroups,
  MAX_TRACKING_GROUPS,
  trackingGroupFrom,
  trackingGroupOutput,
} from "./tracking-group.ts";

/** `modules.biometrics.reorderTrackingGroups`. */
export const reorderTrackingGroups = defineCapability({
  id: "modules.biometrics.reorderTrackingGroups",
  kind: "command",
  description:
    "Put the user's tracking groups in a new order. `ids` lists every one of the user's groups, each once, in the order wanted; each group that moves gets a new version. Returns the groups in their new order. Fails with conflict when `ids` is not exactly the user's groups, e.g. one was created or deleted since they were listed.",
  input: z.strictObject({
    ids: z
      .array(z.uuid())
      .max(MAX_TRACKING_GROUPS)
      .meta({ description: "Every one of the user's tracking group ids, in the order wanted." }),
  }),
  output: z.object({ items: z.array(trackingGroupOutput) }),
  async handler(ctx, { ids }) {
    const current = await liveTrackingGroups(ctx);
    const known = new Set(current.map(({ id }) => id));
    if (
      new Set(ids).size !== ids.length ||
      ids.length !== known.size ||
      ids.some((id) => !known.has(id))
    ) {
      throw new CapabilityError(
        ErrorCode.Conflict,
        "The tracking groups changed since they were listed",
      );
    }
    // Set-based: one statement moves every group whose position changes.
    await ctx.db.execute(sql`
      UPDATE ${trackingGroup}
      SET position = wanted.position - 1, version = ${trackingGroup.version} + 1,
          updated_at = ${ctx.clock.now().toISOString()}
      FROM unnest(${`{${ids.join(",")}}`}::uuid[]) WITH ORDINALITY AS wanted(id, position)
      WHERE ${trackingGroup.id} = wanted.id AND ${trackingGroup.userId} = ${ctx.userId}
        AND ${trackingGroup.deletedAt} IS NULL AND ${trackingGroup.position} <> wanted.position - 1
    `);
    return { items: (await liveTrackingGroups(ctx)).map(trackingGroupFrom) };
  },
});
