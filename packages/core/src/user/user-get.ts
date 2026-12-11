import { z } from "zod";
import { defineCapability } from "../capability/capability.ts";
import { CapabilityError, ErrorCode } from "../capability/result.ts";
import { findUserById } from "./user-store.ts";

export const userGet = defineCapability({
  id: "core.user.get",
  kind: "query",
  description:
    "Get the user's profile: the display name they chose, used to greet and address them.",
  input: z.strictObject({}),
  output: z.object({ displayName: z.string() }),
  async handler(ctx) {
    const user = await findUserById(ctx.db, ctx.userId);
    if (!user) throw new CapabilityError(ErrorCode.NotFound, "Subject user not found");
    return { displayName: user.displayName };
  },
});
