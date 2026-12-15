import type { CapabilityContext } from "@wellkin/core/server";
import { z } from "zod";
import { customizationsOf, effectiveWording, type OwnerContent } from "./content-entry.ts";

// What publishing a version would change for its owner's users (ADR 0010): the content entries
// whose wording differs from the live version's. Publishing replaces the live version whole, so
// a version based on an older live version changes exactly what differs, with no merge.

export const changeOutput = z.object({
  key: z.string(),
  liveWording: z.string().meta({
    description:
      "The wording users see now: the live version's, or the default where it has none or its customization no longer fits.",
  }),
  wording: z.string().meta({
    description:
      "The wording users would see: the version's customization, or the default where it has none or its customization no longer fits.",
  }),
});
export type ChangeOutput = z.infer<typeof changeOutput>;

/**
 * The entries of `content` whose wording in version `id` differs from the live version `liveId`
 * (null: none, so every entry has its default), in catalogue order, each by the wording users
 * would see: a customization that no longer fits its entry shows the default. Customizations of
 * keys no longer in the catalogue are ignored, as they show nowhere.
 */
export async function changesOf(
  ctx: CapabilityContext,
  content: OwnerContent,
  id: string,
  liveId: string | null,
): Promise<ChangeOutput[]> {
  const customized = await customizationsOf(ctx, id);
  const live = liveId === null ? new Map<string, string>() : await customizationsOf(ctx, liveId);
  return Object.keys(content.catalogue).flatMap((key) => {
    const liveWording = effectiveWording(content, key, live.get(key));
    const wording = effectiveWording(content, key, customized.get(key));
    return liveWording === wording ? [] : [{ key, liveWording, wording }];
  });
}
