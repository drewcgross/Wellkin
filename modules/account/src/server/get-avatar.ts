import { defineCapability } from "@wellkin/core/server";
import { z } from "zod";
import { AvatarChoice } from "../account-terms.ts";
import { initials } from "../names.ts";
import { accountOf } from "./account-row.ts";

/** `system.account.getAvatar`: what represents the user in Wellkin. */
export const getAvatar = defineCapability({
  id: "system.account.getAvatar",
  kind: "query",
  description:
    "Get the user's avatar: their choice, initials (the default) or picture, and their initials, the first letter of their first and last name, or of whichever they gave. Initials are null with neither name; the avatar is then a neutral one. The preferred name never changes them. Fails with not_found when the user has no account.",
  input: z.strictObject({}),
  output: z.object({
    choice: z.enum([AvatarChoice.Initials, AvatarChoice.Picture]),
    initials: z.string().nullable(),
  }),
  async handler(ctx) {
    const row = await accountOf(ctx);
    return { choice: row.avatar, initials: initials(row) };
  },
});
