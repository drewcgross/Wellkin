import { defineCapability, type ServerModule } from "@wellkin/core/server";
import { z } from "zod";
import { customizationsOf, entryOf, entryOutput, ownerContent } from "./content-entry.ts";
import { findVersion, presented, versionId, versionOutput } from "./content-version.ts";

/** `system.content.listEntries`, over the catalogues of the registered content owners. */
export function listEntries(registered: readonly ServerModule[]) {
  return defineCapability({
    id: "system.content.listEntries",
    kind: "query",
    scope: "global",
    requiresAdministrator: true,
    description:
      "List every content entry of a content version's owner, in catalogue order: its key, key group, presentation type, default wording, the version's wording, whether the version customizes it, and the parameters the default uses with their descriptions and sample values. Unpaged: an owner's catalogue is fixed in code, so the list is bounded. Fails with not_found for a version that doesn't exist or was discarded, or whose owner isn't registered. Administrators only.",
    input: z.strictObject({ version: versionId }),
    output: z.object({ version: versionOutput, items: z.array(entryOutput) }),
    async handler(ctx, request) {
      const row = await findVersion(ctx, request.version);
      const content = ownerContent(registered, row);
      const customized = await customizationsOf(ctx, row.id);
      return {
        version: presented(row),
        items: Object.keys(content.catalogue).map((key) =>
          entryOf(content, key, customized.get(key)),
        ),
      };
    },
  });
}
