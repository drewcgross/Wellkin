import { defineCapability, expectedVersionField, UPLOAD_BODY_LIMIT } from "@wellkin/core/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { MAX_REFERENCE_IMAGES } from "../reference-images.ts";
import { REFERENCE_LINKS_MAX, referenceLinkFields } from "../reference-links.ts";
import { addLink } from "./add-reference-link.ts";
import { ADMINISTRATOR_ONLY } from "./administrator-only.ts";
import { editLink, removeLink } from "./edit-reference-link.ts";
import { findSystemExercise } from "./exercise-writes.ts";
import { findSystemImage, imageThumbnailOutput } from "./reference-image-store.ts";
import { addImage, imageId } from "./reference-images.ts";
import { findSystemLink, referenceLinkOutput, storedUrl } from "./reference-link-store.ts";
import { exerciseImage } from "./schema.ts";

// How administrators maintain a system exercise's reference links and images (ADR 0012). Users
// read them through listReferenceLinks, getExercise and getExerciseImage.

const linkId = z.uuid().meta({ description: "The reference link's id." });
const systemExercise = z.uuid().meta({ description: "The system exercise's id." });

export const addSystemReferenceLink = defineCapability({
  id: "modules.training.addSystemReferenceLink",
  kind: "command",
  ...ADMINISTRATOR_ONLY,
  description: `Add a reference link to a system exercise, retired ones included, as addReferenceLink does to a user's own: an https address on a site Wellkin allows, with an optional label, listed after its other links. Every user sees it. Idempotent on its id (outcome \`replayed\`); different input under the same id fails with conflict. Fails with not_found if there is no such system exercise, and with rule_violation on \`url\` as addReferenceLink does, or on \`exercise\` (\`too_many\`) when it already has ${REFERENCE_LINKS_MAX}. Administrators only.`,
  input: z.strictObject({
    id: z.uuidv7().meta({ description: "A UUIDv7 the client makes for the link." }),
    exercise: systemExercise,
    ...referenceLinkFields,
  }),
  output: referenceLinkOutput,
  async handler(ctx, { id, ...input }) {
    const url = storedUrl(input.url);
    const target = await findSystemExercise(ctx, input.exercise);
    return addLink(ctx, target, { id, url, label: input.label ?? null }, (link) =>
      findSystemLink(ctx, link),
    );
  },
});

export const editSystemReferenceLink = defineCapability({
  id: "modules.training.editSystemReferenceLink",
  kind: "command",
  ...ADMINISTRATOR_ONLY,
  description:
    "Change a reference link on a system exercise: its address and label, both given in full (a label left out is cleared). Fails with not_found if there is no such link on a system exercise or it was removed, with conflict if expectedVersion is not its current version, and with rule_violation on `url` as addReferenceLink does. Administrators only.",
  input: z.strictObject({
    id: linkId,
    ...referenceLinkFields,
    expectedVersion: expectedVersionField("reference link"),
  }),
  output: referenceLinkOutput,
  async handler(ctx, { id, expectedVersion, ...input }) {
    const url = storedUrl(input.url);
    return editLink(ctx, await findSystemLink(ctx, id), expectedVersion, {
      url,
      label: input.label ?? null,
    });
  },
});

export const removeSystemReferenceLink = defineCapability({
  id: "modules.training.removeSystemReferenceLink",
  kind: "command",
  ...ADMINISTRATOR_ONLY,
  description:
    "Remove a reference link from a system exercise. Removing one already removed changes nothing. Fails with not_found if there is no such link on a system exercise. Administrators only.",
  input: z.strictObject({ id: linkId }),
  output: z.object({ id: linkId }),
  async handler(ctx, { id }) {
    await removeLink(ctx, await findSystemLink(ctx, id));
    return { id };
  },
});

export const addSystemExerciseImage = defineCapability({
  id: "modules.training.addSystemExerciseImage",
  kind: "command",
  ...ADMINISTRATOR_ONLY,
  description: `Add a reference image to a system exercise, retired ones included, as addExerciseImage does to a user's own: a JPEG, PNG or WebP file, base64-encoded, turned upright, shrunk to at most 1600 px, re-encoded as WebP without metadata, with a 320 px thumbnail. Every user sees it. The administrator is responsible for having the right to use it. An exercise holds up to ${MAX_REFERENCE_IMAGES} images. Idempotent on id (outcome \`replayed\`). Fails with not_found if there is no such system exercise or the id is another exercise's image, and with rule_violation on \`image\` as addExerciseImage does. Administrators only.`,
  bodyLimit: UPLOAD_BODY_LIMIT,
  input: z.strictObject({
    id: z.uuidv7().meta({ description: "A UUIDv7 the client makes for the image." }),
    exercise: systemExercise,
    image: z.base64().max(UPLOAD_BODY_LIMIT),
  }),
  output: imageThumbnailOutput,
  handler: async (ctx, input) =>
    addImage(ctx, await findSystemExercise(ctx, input.exercise), input),
});

export const removeSystemExerciseImage = defineCapability({
  id: "modules.training.removeSystemExerciseImage",
  kind: "command",
  ...ADMINISTRATOR_ONLY,
  description:
    "Remove a reference image from a system exercise. It is deleted for good; users' copies of the exercise keep their own. Fails with not_found if there is no such image on a system exercise (removing it twice included). Administrators only.",
  input: z.strictObject({ id: imageId }),
  output: z.object({ id: imageId }),
  async handler(ctx, { id }) {
    await findSystemImage(ctx, id);
    await ctx.db.delete(exerciseImage).where(eq(exerciseImage.id, id));
    return { id };
  },
});
