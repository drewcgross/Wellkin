import { CapabilityError, ErrorCode } from "@wellkin/core";
import type { CapabilityContext } from "@wellkin/core/server";
import { asc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { findVisibleExercise } from "./exercise-reads.ts";
import { exerciseImage } from "./schema.ts";

// Reference images are read and changed through their exercise: whoever may see the exercise
// sees its images, and only its owner adds or removes them.

type User = CapabilityContext<"user">;

export const webpDataUrl = (bytes: Buffer) => `data:image/webp;base64,${bytes.toString("base64")}`;

/** A reference image as an exercise's page lists it. */
export const imageThumbnailOutput = z.object({
  id: z.uuid(),
  thumbnail: z.string().meta({
    description: "The image at most 320 px on its long edge, as a data:image/webp;base64 URL.",
  }),
});

/** The thumbnails of the exercise `exerciseId`'s images, in the order they were added. */
export async function thumbnailsOf(ctx: User, exerciseId: string) {
  const rows = await ctx.db
    .select({ id: exerciseImage.id, thumbnail: exerciseImage.thumbnail })
    .from(exerciseImage)
    .where(eq(exerciseImage.exerciseId, exerciseId))
    .orderBy(asc(exerciseImage.createdAt), asc(exerciseImage.id));
  return rows.map((row) => ({ id: row.id, thumbnail: webpDataUrl(row.thumbnail) }));
}

/**
 * The image `id` with its exercise, when the user may see that exercise; else not_found, so the
 * answer never tells another user's image from a missing one.
 */
export async function findVisibleImage(ctx: User, id: string) {
  const [row] = await ctx.db.select().from(exerciseImage).where(eq(exerciseImage.id, id));
  const notFound = () => new CapabilityError(ErrorCode.NotFound, "No such image", { id });
  if (!row) throw notFound();
  try {
    return { image: row, exercise: await findVisibleExercise(ctx, row.exerciseId) };
  } catch {
    throw notFound();
  }
}

/**
 * Copies every image of `sourceId` onto `copyId`, as new images: the copy keeps them whatever
 * later happens at the source. Done in the database, so the bytes never pass through the server.
 */
export async function copyImages(ctx: User, sourceId: string, copyId: string) {
  const sources = await ctx.db
    .select({ id: exerciseImage.id })
    .from(exerciseImage)
    .where(eq(exerciseImage.exerciseId, sourceId))
    .orderBy(asc(exerciseImage.createdAt), asc(exerciseImage.id));
  const now = ctx.clock.now();
  for (const [index, source] of sources.entries()) {
    // One millisecond apart, so the copy keeps the source's order.
    const createdAt = new Date(now.getTime() + index);
    await ctx.db.insert(exerciseImage).select(
      ctx.db
        .select({
          id: sql`${ctx.ids.next()}::uuid`.as("id"),
          exerciseId: sql`${copyId}::uuid`.as("exercise_id"),
          image: exerciseImage.image,
          width: exerciseImage.width,
          height: exerciseImage.height,
          thumbnail: exerciseImage.thumbnail,
          createdAt: sql`${createdAt.toISOString()}::timestamptz`.as("created_at"),
        })
        .from(exerciseImage)
        .where(eq(exerciseImage.id, source.id)),
    );
  }
}
