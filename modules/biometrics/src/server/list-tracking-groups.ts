import { defineCapability } from "@wellkin/core/server";
import { z } from "zod";
import { liveTrackingGroups, trackingGroupFrom, trackingGroupOutput } from "./tracking-group.ts";

/** `modules.biometrics.listTrackingGroups`. */
export const listTrackingGroups = defineCapability({
  id: "modules.biometrics.listTrackingGroups",
  kind: "query",
  description:
    "List the user's tracking groups in their order: named sets of measurements the user organises for review, each with its measurement ids in order. A tracking group is independent of check-ins: being in one never means a measurement is collected, and it implies no schedule.",
  input: z.strictObject({}),
  output: z.object({ items: z.array(trackingGroupOutput) }),
  async handler(ctx) {
    return { items: (await liveTrackingGroups(ctx)).map(trackingGroupFrom) };
  },
});
