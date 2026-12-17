import { CapabilityError, ErrorCode } from "@wellkin/core";
import { defineCapability } from "@wellkin/core/server";
import { z } from "zod";
import { AvatarChoice, PICTURE_MAX_BYTES } from "../account-terms.ts";
import { accountOf } from "./account-row.ts";
import { avatarOf, avatarOutput, deleteLivePicture, setAvatarChoice } from "./avatar.ts";
import { pictureViolation } from "./picture-file.ts";
import { picture } from "./schema.ts";

// Twice the base64 of the largest picture: anything longer is refused before it is decoded, while
// a picture just over the limit still gets the typed too_large.
const BASE64_MAX = Math.ceil(PICTURE_MAX_BYTES / 3) * 4 * 2;

/** `system.account.uploadPicture`: the user's avatar becomes a picture they upload. */
export const uploadPicture = defineCapability({
  id: "system.account.uploadPicture",
  kind: "command",
  description: `Store a picture as the user's avatar and choose it, replacing any picture they had. The picture is a WebP file of up to ${PICTURE_MAX_BYTES} bytes, sent base64-encoded. Returns the avatar as getAvatar does. Fails with rule_violation on \`image\` when it isn't WebP or its signature doesn't match its length (\`not_webp\`), or is too large (\`too_large\`); the previous picture is then kept. Fails with not_found when the user has no account.`,
  input: z.strictObject({ image: z.base64().max(BASE64_MAX) }),
  output: avatarOutput,
  async handler(ctx, { image }) {
    const bytes = Buffer.from(image, "base64");
    const rule = pictureViolation(bytes);
    if (rule) {
      throw new CapabilityError(ErrorCode.RuleViolation, "The picture breaks a rule", {
        violations: [{ field: "image", rule }],
      });
    }
    await accountOf(ctx);
    const now = ctx.clock.now();
    await deleteLivePicture(ctx, now);
    await ctx.db.insert(picture).values({
      id: ctx.ids.next(),
      userId: ctx.userId,
      image: bytes,
      createdAt: now,
      updatedAt: now,
    });
    await setAvatarChoice(ctx, AvatarChoice.Picture, now);
    return avatarOf(ctx);
  },
});
