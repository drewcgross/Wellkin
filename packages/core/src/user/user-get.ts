import { z } from "zod";
import { defineCapability } from "../capability/capability.ts";
import { CapabilityError, ErrorCode } from "../capability/result.ts";
import { findAdministratorGrant } from "../administrator/administrator-grant.ts";
import { findUserById } from "./user-store.ts";

export const userGet = defineCapability({
  id: "core.user.get",
  kind: "query",
  description:
    "Get the user's profile: their id, the display name they chose, used to greet and address them, and whether they are an administrator.",
  input: z.strictObject({}),
  output: z.object({
    id: z.string().meta({ description: "The user's stable id." }),
    displayName: z.string(),
    administrator: z.boolean().meta({
      description:
        "Whether the user may use administration tools. Grants no access to other users' data.",
    }),
  }),
  async handler(ctx) {
    const user = await findUserById(ctx.db, ctx.userId);
    if (!user) throw new CapabilityError(ErrorCode.NotFound, "Subject user not found");
    const grant = await findAdministratorGrant(ctx.db, user.id);
    return { id: user.id, displayName: user.displayName, administrator: grant !== null };
  },
});
