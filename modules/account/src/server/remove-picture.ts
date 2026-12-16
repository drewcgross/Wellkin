import { defineCapability } from "@wellkin/core/server";
import { z } from "zod";
import { AvatarChoice } from "../account-terms.ts";
import { accountOf } from "./account-row.ts";
import { avatarOf, avatarOutput, deleteLivePicture, setAvatarChoice } from "./avatar.ts";

/** `system.account.removePicture`: the user's avatar goes back to their initials. */
export const removePicture = defineCapability({
  id: "system.account.removePicture",
  kind: "command",
  description:
    "Remove the user's picture and return their avatar to their initials. With no picture, nothing changes. Returns the avatar as getAvatar does. Fails with not_found when the user has no account.",
  input: z.strictObject({}),
  output: avatarOutput,
  async handler(ctx) {
    await accountOf(ctx);
    const now = ctx.clock.now();
    await deleteLivePicture(ctx, now);
    await setAvatarChoice(ctx, AvatarChoice.Initials, now);
    return avatarOf(ctx);
  },
});
