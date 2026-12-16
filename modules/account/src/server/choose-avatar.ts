import { CapabilityError, ErrorCode } from "@wellkin/core";
import { defineCapability } from "@wellkin/core/server";
import { z } from "zod";
import { AvatarChoice, AvatarRule } from "../account-terms.ts";
import { accountOf } from "./account-row.ts";
import { avatarOf, avatarOutput, livePictureOf, setAvatarChoice } from "./avatar.ts";

/** `system.account.chooseAvatar`: the user picks what represents them, keeping their picture. */
export const chooseAvatar = defineCapability({
  id: "system.account.chooseAvatar",
  kind: "command",
  description:
    "Choose what the user's avatar shows: their initials or their picture. Choosing initials keeps the picture, so it can be chosen again. Returns the avatar as getAvatar does. Fails with rule_violation on `choice` (`no_picture`) when the picture is chosen and the user has none, and with not_found when the user has no account.",
  input: z.strictObject({ choice: z.enum([AvatarChoice.Initials, AvatarChoice.Picture]) }),
  output: avatarOutput,
  async handler(ctx, { choice }) {
    await accountOf(ctx);
    if (choice === AvatarChoice.Picture && !(await livePictureOf(ctx))) {
      throw new CapabilityError(ErrorCode.RuleViolation, "The user has no picture", {
        violations: [{ field: "choice", rule: AvatarRule.NoPicture }],
      });
    }
    await setAvatarChoice(ctx, choice, ctx.clock.now());
    return avatarOf(ctx);
  },
});
