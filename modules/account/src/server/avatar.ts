import type { CapabilityContext } from "@wellkin/core/server";
import { and, eq, isNull, sql } from "drizzle-orm";
import { z } from "zod";
import { AvatarChoice } from "../account-terms.ts";
import { initials } from "../names.ts";
import { accountOf } from "./account-row.ts";
import { account, picture } from "./schema.ts";

/** The avatar as the module's capabilities return it. */
export const avatarOutput = z.object({
  choice: z.enum([AvatarChoice.Initials, AvatarChoice.Picture]),
  initials: z.string().nullable(),
  /** The user's picture as a `data:image/webp;base64,` URL, whether or not it is chosen; null with none. */
  picture: z.string().nullable(),
});

/** The subject user's live picture row, if they have one. */
export async function livePictureOf(ctx: CapabilityContext<"user">) {
  const [row] = await ctx.db
    .select()
    .from(picture)
    .where(and(eq(picture.userId, ctx.userId), isNull(picture.deletedAt)));
  return row;
}

/** The subject user's avatar; not_found when they have no account. */
export async function avatarOf(
  ctx: CapabilityContext<"user">,
): Promise<z.input<typeof avatarOutput>> {
  const row = await accountOf(ctx);
  const live = await livePictureOf(ctx);
  return {
    choice: row.avatar,
    initials: initials(row),
    picture: live ? `data:image/webp;base64,${live.image.toString("base64")}` : null,
  };
}

/** Soft-deletes the subject user's live picture, if they have one. */
export async function deleteLivePicture(ctx: CapabilityContext<"user">, now: Date) {
  await ctx.db
    .update(picture)
    .set({ deletedAt: now, updatedAt: now, version: sql`${picture.version} + 1` })
    .where(and(eq(picture.userId, ctx.userId), isNull(picture.deletedAt)));
}

/**
 * Stores what the subject user's avatar shows. Personal details' version stays: the avatar is
 * changed apart from them, so it never makes a details form stale.
 */
export async function setAvatarChoice(
  ctx: CapabilityContext<"user">,
  choice: AvatarChoice,
  now: Date,
) {
  await ctx.db
    .update(account)
    .set({ avatar: choice, updatedAt: now })
    .where(eq(account.id, ctx.userId));
}
