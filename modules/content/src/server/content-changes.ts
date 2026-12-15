import type { CapabilityContext } from "@wellkin/core/server";
import { z } from "zod";
import { customizationsOf, type OwnerContent } from "./content-entry.ts";

// What publishing a version would change for its owner's users (ADR 0010): the content entries
// whose wording differs from the live version's. Publishing replaces the live version whole, so
// a version based on an older live version changes exactly what differs, with no merge.

export const changeOutput = z.object({
  key: z.string(),
  liveWording: z.string().meta({
    description: "The wording users see now: the live version's, or the default.",
  }),
  wording: z
    .string()
    .meta({ description: "The version's wording: its customization, or the default." }),
});
export type ChangeOutput = z.infer<typeof changeOutput>;

/**
 * The entries of `content` whose wording in version `id` differs from the live version `liveId`
 * (null: none, so every entry has its default), in catalogue order. Customizations of keys no
 * longer in the catalogue are ignored, as they show nowhere.
 */
export async function changesOf(
  ctx: CapabilityContext,
  content: OwnerContent,
  id: string,
  liveId: string | null,
): Promise<ChangeOutput[]> {
  const customized = await customizationsOf(ctx, id);
  const live = liveId === null ? new Map<string, string>() : await customizationsOf(ctx, liveId);
  return Object.entries(content.catalogue).flatMap(([key, fallback]) => {
    const liveWording = live.get(key) ?? fallback;
    const wording = customized.get(key) ?? fallback;
    return liveWording === wording ? [] : [{ key, liveWording, wording }];
  });
}
