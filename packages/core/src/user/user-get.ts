import { z } from "zod";
import { defineCapability } from "../capability/capability.ts";
import { CapabilityError, ErrorCode } from "../capability/result.ts";
import { findUserById } from "./user-store.ts";

export const userGet = defineCapability({
  id: "core.user.get",
  kind: "query",
  description:
    "Get the user's profile: their id, and the display name they chose, used to greet and address them.",
  input: z.strictObject({}),
  output: z.object({
    id: z.string().meta({ description: "The user's stable id." }),
    displayName: z.string(),
  }),
  async handler(ctx) {
    const user = await findUserById(ctx.db, ctx.userId);
    if (!user) throw new CapabilityError(ErrorCode.NotFound, "Subject user not found");
    return { id: user.id, displayName: user.displayName };
  },
});
