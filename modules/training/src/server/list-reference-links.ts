import { defineCapability } from "@wellkin/core/server";
import { z } from "zod";
import { findVisibleExercise } from "./exercise-reads.ts";
import { linkOf, linksOf, referenceLinkOutput } from "./reference-link-store.ts";

export const listReferenceLinks = defineCapability({
  id: "modules.training.listReferenceLinks",
  kind: "query",
  description:
    "List an exercise's reference links in the order they were added: a system exercise's or one of the user's own, retired ones included. Each is an https address with an optional label. A link whose site Wellkin has since stopped allowing is still listed, to show as text rather than as a link. Unpaged: an exercise has at most 10. Fails with not_found if there is no such exercise or it is another user's.",
  input: z.strictObject({ exercise: z.uuid().meta({ description: "The exercise's id." }) }),
  output: z.object({ items: z.array(referenceLinkOutput) }),
  async handler(ctx, input) {
    const { id } = await findVisibleExercise(ctx, input.exercise);
    return { items: (await linksOf(ctx, id)).map(linkOf) };
  },
});
