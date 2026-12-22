import { CapabilityError, ErrorCode } from "@wellkin/core";
import {
  type CapabilityContext,
  CreateOutcome,
  defineCapability,
  outcome,
  UPLOAD_BODY_LIMIT,
} from "@wellkin/core/server";
import { count, eq } from "drizzle-orm";
import { z } from "zod";
import { MAX_REFERENCE_IMAGES, ReferenceImageRule } from "../reference-images.ts";
import { findOwnExercise } from "./exercise-writes.ts";
import { ReferenceImageRefused, referenceImageOf } from "./reference-image-file.ts";
import { findVisibleImage, imageThumbnailOutput, webpDataUrl } from "./reference-image-store.ts";
import { type ExerciseRow, exercise, exerciseImage } from "./schema.ts";

export const imageId = z.uuid().meta({ description: "The reference image's id." });

const refused = (rule: ReferenceImageRule) =>
  new CapabilityError(ErrorCode.RuleViolation, "The image breaks a rule", {
    violations: [{ field: "image", rule }],
  });

/** The image `id` when it is on one of the user's own exercises; else not_found. */
async function findOwnImage(ctx: CapabilityContext<"user">, id: string) {
  const found = await findVisibleImage(ctx, id);
  if (found.exercise.ownerId !== ctx.userId) {
    throw new CapabilityError(ErrorCode.NotFound, "No such image", { id });
  }
  return found.image;
}

export const addExerciseImage = defineCapability({
  id: "modules.training.addExerciseImage",
  kind: "command",
  description: `Add a reference image to one of the user's own exercises, retired ones included. The image is a JPEG, PNG or WebP file, sent base64-encoded; the server turns it upright, shrinks it to at most 1600 px on its long edge, re-encodes it as WebP without any metadata (camera, place), and makes a 320 px thumbnail. An exercise holds up to ${MAX_REFERENCE_IMAGES} images. Returns the image's id and thumbnail. Idempotent on id: a retry with the same id returns the stored image (outcome \`replayed\`). Fails with not_found when the exercise is a system exercise, another user's, deleted or missing, or the id is another exercise's image; with rule_violation on \`image\` when it isn't a JPEG, PNG or WebP that decodes (\`not_image\`), has too many pixels (\`too_large\`), or the exercise already holds ${MAX_REFERENCE_IMAGES} (\`too_many\`).`,
  bodyLimit: UPLOAD_BODY_LIMIT,
  input: z.strictObject({
    id: z.uuidv7().meta({
      description: "A UUIDv7 the client makes for the image. Retrying with the same id is safe.",
    }),
    exercise: z.uuid().meta({ description: "The user's own exercise to add it to." }),
    image: z.base64().max(UPLOAD_BODY_LIMIT),
  }),
  output: imageThumbnailOutput,
  handler: async (ctx, input) => addImage(ctx, await findOwnExercise(ctx, input.exercise), input),
});

/**
 * Adds the image `input.id` to `target`, an exercise the caller may change, after its other
 * images. Idempotent on the id; an id another exercise's image has fails with not_found.
 */
export async function addImage(
  ctx: CapabilityContext,
  target: ExerciseRow,
  input: { id: string; image: string },
) {
  const [existing] = await ctx.db
    .select({ exerciseId: exerciseImage.exerciseId, thumbnail: exerciseImage.thumbnail })
    .from(exerciseImage)
    .where(eq(exerciseImage.id, input.id));
  if (existing) {
    if (existing.exerciseId !== target.id) {
      throw new CapabilityError(ErrorCode.NotFound, "No such image", { id: input.id });
    }
    return outcome(CreateOutcome.Replayed, {
      id: input.id,
      thumbnail: webpDataUrl(existing.thumbnail),
    });
  }

  let file: Awaited<ReturnType<typeof referenceImageOf>>;
  try {
    file = await referenceImageOf(Buffer.from(input.image, "base64"));
  } catch (error) {
    if (error instanceof ReferenceImageRefused) throw refused(error.rule);
    throw error;
  }
  // Holds the exercise until this transaction ends, so two uploads at once can't both see
  // room for one more.
  await ctx.db
    .select({ id: exercise.id })
    .from(exercise)
    .where(eq(exercise.id, target.id))
    .for("update");
  const [held] = await ctx.db
    .select({ images: count() })
    .from(exerciseImage)
    .where(eq(exerciseImage.exerciseId, target.id));
  if ((held?.images ?? 0) >= MAX_REFERENCE_IMAGES) throw refused(ReferenceImageRule.TooMany);

  await ctx.db.insert(exerciseImage).values({
    id: input.id,
    exerciseId: target.id,
    ...file,
    createdAt: ctx.clock.now(),
  });
  return outcome(CreateOutcome.Created, { id: input.id, thumbnail: webpDataUrl(file.thumbnail) });
}

export const getExerciseImage = defineCapability({
  id: "modules.training.getExerciseImage",
  kind: "query",
  description:
    "Get one reference image in full, of an exercise the user can read (a system exercise or their own): the image at most 1600 px on its long edge as a data:image/webp;base64 URL, with its width and height in pixels. Fails with not_found if there is no such image or its exercise is another user's or deleted.",
  input: z.strictObject({ id: imageId }),
  output: z.object({
    id: imageId,
    exercise: z.uuid().meta({ description: "The exercise it is on." }),
    image: z.string(),
    width: z.number().int().positive(),
    height: z.number().int().positive(),
  }),
  async handler(ctx, { id }) {
    const { image } = await findVisibleImage(ctx, id);
    return {
      id,
      exercise: image.exerciseId,
      image: webpDataUrl(image.image),
      width: image.width,
      height: image.height,
    };
  },
});

export const removeExerciseImage = defineCapability({
  id: "modules.training.removeExerciseImage",
  kind: "command",
  description:
    "Remove a reference image from one of the user's own exercises. It is deleted for good; copies of the exercise keep their own. Fails with not_found if there is no such image (removing it twice included) or its exercise isn't the user's own.",
  input: z.strictObject({ id: imageId }),
  output: z.object({ id: imageId }),
  async handler(ctx, { id }) {
    await findOwnImage(ctx, id);
    await ctx.db.delete(exerciseImage).where(eq(exerciseImage.id, id));
    return { id };
  },
});
