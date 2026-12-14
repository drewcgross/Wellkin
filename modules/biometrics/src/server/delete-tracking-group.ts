import { defineCapability } from "@wellkin/core/server";
import { z } from "zod";
import {
  expectedTrackingGroupVersion,
  findOwnTrackingGroup,
  trackingGroupId,
  writeNextTrackingGroupVersion,
} from "./tracking-group.ts";

/** `modules.biometrics.deleteTrackingGroup`. */
export const deleteTrackingGroup = defineCapability({
  id: "modules.biometrics.deleteTrackingGroup",
  kind: "command",
  description:
    "Delete one of the user's tracking groups. Its measures, their readings and check-ins are unchanged. Fails with conflict if expectedVersion is not the group's current version, and with not_found if there is no such group or it was already deleted.",
  input: z.strictObject({ id: trackingGroupId, expectedVersion: expectedTrackingGroupVersion }),
  output: z.object({
    id: z.string(),
    version: z.number().int().meta({ description: "The deleted group's final version." }),
  }),
  async handler(ctx, { id, expectedVersion }) {
    const row = await findOwnTrackingGroup(ctx, id, expectedVersion);
    const deleted = await writeNextTrackingGroupVersion(ctx, row, { deletedAt: ctx.clock.now() });
    return { id: deleted.id, version: deleted.version };
  },
});
