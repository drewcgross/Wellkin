import { defineCapability, type ServerModule } from "@wellkin/core/server";
import { z } from "zod";
import {
  customizationOutput,
  customizationsOf,
  entryOf,
  entryOutput,
  ownerContent,
} from "./content-entry.ts";
import {
  findVersion,
  liveVersionOf,
  presented,
  versionId,
  versionOutput,
} from "./content-version.ts";
import { ADMINISTRATOR_ONLY } from "./administrator-only.ts";

/** `system.content.listEntries`, over the catalogues of the registered content owners. */
export function listEntries(registered: readonly ServerModule[]) {
  return defineCapability({
    id: "system.content.listEntries",
    kind: "query",
    ...ADMINISTRATOR_ONLY,
    description:
      "List every content entry of a content version's owner, in catalogue order: its key, key group, presentation type, default wording, the version's wording, whether the version customizes it, the live version's wording, and the parameters the default uses with their descriptions and sample values. Also lists the version's customizations of keys no longer in the owner's catalogue: kept, but used nowhere. Unpaged: an owner's catalogue is fixed in code, so the list is bounded. Fails with not_found for a version that doesn't exist or was discarded, or whose owner isn't registered. Administrators only.",
    input: z.strictObject({ version: versionId }),
    output: z.object({
      version: versionOutput,
      liveVersion: z.number().int().nullable().meta({
        description: "The number of the owner's live version; null while it has none.",
      }),
      items: z.array(entryOutput),
      unused: z.array(customizationOutput).meta({
        description:
          "The version's customizations of keys no longer in the owner's catalogue, by key: kept, but no text uses them.",
      }),
    }),
    async handler(ctx, request) {
      const row = await findVersion(ctx, request.version);
      const content = ownerContent(registered, row);
      const customized = await customizationsOf(ctx, row.id);
      const live = await liveVersionOf(ctx, row.owner);
      const liveCustomized = live
        ? await customizationsOf(ctx, live.id)
        : new Map<string, string>();
      return {
        version: presented(row, live?.id ?? null),
        liveVersion: live?.number ?? null,
        items: Object.keys(content.catalogue).map((key) =>
          entryOf(content, key, customized.get(key), liveCustomized.get(key)),
        ),
        unused: [...customized]
          .filter(([key]) => content.catalogue[key] === undefined)
          .map(([key, wording]) => ({ key, wording }))
          .toSorted((a, b) => a.key.localeCompare(b.key)),
      };
    },
  });
}
