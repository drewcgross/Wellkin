import { defineCapability } from "@wellkin/core/server";
import { z } from "zod";
import { exerciseOutput, plannedAsFields } from "./exercise-output.ts";
import { exerciseOf, findVisibleExercise, plannedAs, vocabulariesOf } from "./exercise-reads.ts";
import { imageThumbnailOutput, thumbnailsOf } from "./reference-image-store.ts";

export const getExercise = defineCapability({
  id: "modules.training.getExercise",
  kind: "query",
  description:
    "Get one exercise by id: a system exercise or one of the user's own, retired ones included (marked by retiredAt). Returns its name, alternate names, origin, description, numbered instructions, activity category, exercise family, primary and secondary muscle group ids, equipment requirement, the performance field ids that apply in catalogue order, laterality, load basis, distance scale, what its activity category is and the distance its pace is shown per, version, and its reference images' thumbnails in the order they were added (getExerciseImage gives one in full). Vocabulary items come with their current name. Fails with not_found if there is no such exercise or it is another user's.",
  input: z.strictObject({ id: z.uuid().meta({ description: "The exercise's id." }) }),
  output: exerciseOutput.extend({ ...plannedAsFields, images: z.array(imageThumbnailOutput) }),
  async handler(ctx, { id }) {
    const row = await findVisibleExercise(ctx, id);
    const vocabularies = await vocabulariesOf(ctx, [row]);
    return {
      ...exerciseOf(row, vocabularies),
      ...plannedAs(row, vocabularies.catalogueKeys),
      images: await thumbnailsOf(ctx, row.id),
    };
  },
});
