import { defineCapability } from "@wellkin/core/server";
import { z } from "zod";
import { accountOf } from "./account-row.ts";

/** `system.account.getAccount`: how the user is known to Wellkin. */
export const getAccount = defineCapability({
  id: "system.account.getAccount",
  kind: "query",
  description:
    "Get the user's account: their username, in the case they gave it, and their email address, lowercase. Both are unique ignoring case. Fails with not_found when the user has no account.",
  input: z.strictObject({}),
  output: z.object({ username: z.string(), email: z.string() }),
  async handler(ctx) {
    const { username, email } = await accountOf(ctx);
    return { username, email };
  },
});
