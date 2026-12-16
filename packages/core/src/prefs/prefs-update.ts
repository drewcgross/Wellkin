import { z } from "zod";
import { defineCapability } from "../capability/capability.ts";
import { CapabilityError, ErrorCode } from "../capability/result.ts";
import { isIanaTimeZone } from "../time/time-zone.ts";
import { findUserById, updateUserPrefs } from "../user/user-store.ts";
import { prefsOutput, unitSystemSchema } from "./prefs.ts";

export const prefsUpdate = defineCapability({
  id: "core.prefs.update",
  kind: "command",
  description:
    "Change the user's preferences: the unit system they see and enter measurements in (stored readings are never converted) and their IANA timezone, which sets their day boundaries. Fails with conflict if expectedVersion is not the current version.",
  input: z.strictObject({
    unitSystem: unitSystemSchema,
    timeZone: z.string().refine(isIanaTimeZone, "Not an IANA timezone name"),
    expectedVersion: z.number().int().positive(),
  }),
  output: prefsOutput,
  async handler(ctx, { expectedVersion, ...prefs }) {
    const updated = await updateUserPrefs(ctx.db, ctx.clock, ctx.userId, expectedVersion, prefs);
    if (updated) {
      return {
        unitSystem: updated.unitSystem,
        timeZone: updated.timeZone,
        version: updated.version,
      };
    }
    const current = await findUserById(ctx.db, ctx.userId);
    if (!current) throw new CapabilityError(ErrorCode.NotFound, "Subject user not found");
    throw new CapabilityError(ErrorCode.Conflict, "Preferences changed since expectedVersion", {
      currentVersion: current.version,
    });
  },
});
