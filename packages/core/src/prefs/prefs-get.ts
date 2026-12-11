import { z } from "zod";
import { defineCapability } from "../capability/capability.ts";
import { CapabilityError, ErrorCode } from "../capability/result.ts";
import { UnitSystem } from "../user/user.ts";
import { findUserById } from "../user/user-store.ts";

export const prefsGet = defineCapability({
  id: "core.prefs.get",
  kind: "query",
  description:
    "Get the user's preferences: the unit system they see and enter measures in, and their IANA timezone, which sets their day boundaries.",
  input: z.strictObject({}),
  output: z.object({
    unitSystem: z.enum([UnitSystem.Metric, UnitSystem.Imperial]),
    timeZone: z.string(),
  }),
  async handler(ctx) {
    const user = await findUserById(ctx.db, ctx.userId);
    if (!user) throw new CapabilityError(ErrorCode.NotFound, "Subject user not found");
    return { unitSystem: user.unitSystem, timeZone: user.timeZone };
  },
});
