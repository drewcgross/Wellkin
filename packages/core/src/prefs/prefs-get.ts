import { z } from "zod";
import { defineCapability } from "../capability/capability.ts";
import { CapabilityError, ErrorCode } from "../capability/result.ts";
import { findUserById } from "../user/user-store.ts";
import { prefsOf, prefsOutput } from "./prefs.ts";

export const prefsGet = defineCapability({
  id: "core.prefs.get",
  kind: "query",
  description:
    "Get the user's preferences: the unit system they see and enter measurements in, their IANA timezone, which sets their day boundaries, how dates and times are written, and the first day of their week.",
  input: z.strictObject({}),
  output: prefsOutput,
  async handler(ctx) {
    const user = await findUserById(ctx.db, ctx.userId);
    if (!user) throw new CapabilityError(ErrorCode.NotFound, "Subject user not found");
    return prefsOf(user);
  },
});
