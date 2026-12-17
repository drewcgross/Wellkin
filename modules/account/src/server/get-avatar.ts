import { defineCapability } from "@wellkin/core/server";
import { z } from "zod";
import { avatarOf, avatarOutput } from "./avatar.ts";

/**
 * `system.account.getAvatar`: what represents the user in Wellkin. Returns their stored picture
 * whatever they chose, so the avatar chooser can offer it again after the initials are chosen.
 */
export const getAvatar = defineCapability({
  id: "system.account.getAvatar",
  kind: "query",
  description:
    "Get the user's avatar: their choice, initials (the default) or picture; their initials, the first letter of their first and last name, or of whichever they gave; and their picture as a WebP data URL, or null if they have none. The picture is returned even while the initials are chosen, so it can be shown and chosen again. Initials are null with neither name; the avatar is then a neutral one. The preferred name never changes them. Fails with not_found when the user has no account.",
  input: z.strictObject({}),
  output: avatarOutput,
  handler: avatarOf,
});
