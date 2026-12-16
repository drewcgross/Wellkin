import { defineCapability } from "@wellkin/core/server";
import { z } from "zod";
import { MAX_TRACKING_GROUPS } from "../limits.ts";
import { reorder } from "./measurement-set.ts";
import {
  liveTrackingGroups,
  TRACKING_GROUP,
  trackingGroupFrom,
  trackingGroupOutput,
} from "./tracking-group.ts";

/** `modules.biometrics.reorderTrackingGroups`. */
export const reorderTrackingGroups = defineCapability({
  id: "modules.biometrics.reorderTrackingGroups",
  kind: "command",
  description:
    "Put the user's tracking groups in a new order. `ids` lists every one of the user's tracking groups, each once, in the order wanted; each tracking group that moves gets a new version. Returns the tracking groups in their new order. Fails with conflict when `ids` is not exactly the user's tracking groups, e.g. one was created or deleted since they were listed.",
  input: z.strictObject({
    ids: z
      .array(z.uuid())
      .max(MAX_TRACKING_GROUPS)
      .meta({ description: "Every one of the user's tracking group ids, in the order wanted." }),
  }),
  output: z.object({ items: z.array(trackingGroupOutput) }),
  async handler(ctx, { ids }) {
    await reorder(ctx, TRACKING_GROUP, ids, await liveTrackingGroups(ctx));
    return { items: (await liveTrackingGroups(ctx)).map(trackingGroupFrom) };
  },
});
