import { defineCapability } from "@wellkin/core/server";
import { z } from "zod";
import {
  checkInId,
  expectedCheckInVersion,
  findOwnCheckIn,
  storeProvided,
  writeNextCheckInVersion,
} from "./check-in.ts";

/** `modules.biometrics.deleteCheckIn`. */
export const deleteCheckIn = defineCapability({
  id: "modules.biometrics.deleteCheckIn",
  kind: "command",
  description:
    "Delete one of the user's check-ins. Recordings made with it are unchanged. A deleted provided check-in is never provided again. Fails with conflict if expectedVersion is not the check-in's current version, and with not_found if there is no such check-in or it was already deleted.",
  input: z.strictObject({ id: checkInId, expectedVersion: expectedCheckInVersion }),
  output: z.object({
    id: z.string(),
    version: z.number().int().meta({ description: "The deleted check-in's final version." }),
  }),
  async handler(ctx, { id, expectedVersion }) {
    await storeProvided(ctx);
    const row = await findOwnCheckIn(ctx, id, expectedVersion);
    const deleted = await writeNextCheckInVersion(ctx, row, { deletedAt: ctx.clock.now() });
    return { id: deleted.id, version: deleted.version };
  },
});
