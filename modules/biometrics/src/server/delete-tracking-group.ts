import { defineCapability } from "@wellkin/core/server";
import { z } from "zod";
import { deleteSet } from "./measurement-set.ts";
import { expectedTrackingGroupVersion, TRACKING_GROUP, trackingGroupId } from "./tracking-group.ts";

/** `modules.biometrics.deleteTrackingGroup`. */
export const deleteTrackingGroup = defineCapability({
  id: "modules.biometrics.deleteTrackingGroup",
  kind: "command",
  description:
    "Delete one of the user's tracking groups. Its measurements, their readings and check-ins are unchanged. Fails with conflict if expectedVersion is not the tracking group's current version, and with not_found if there is no such tracking group or it was already deleted.",
  input: z.strictObject({ id: trackingGroupId, expectedVersion: expectedTrackingGroupVersion }),
  output: z.object({
    id: z.string(),
    version: z.number().int().meta({ description: "The deleted tracking group's final version." }),
  }),
  async handler(ctx, { id, expectedVersion }) {
    return deleteSet(ctx, TRACKING_GROUP, id, expectedVersion);
  },
});
