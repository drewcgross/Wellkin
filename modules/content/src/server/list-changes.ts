import { defineCapability, type ServerModule } from "@wellkin/core/server";
import { z } from "zod";
import { changeOutput, changesOf } from "./content-changes.ts";
import { ownerContent } from "./content-entry.ts";
import {
  findVersion,
  liveVersionOf,
  presented,
  versionId,
  versionOutput,
} from "./content-version.ts";
import { ADMINISTRATOR_ONLY } from "./administrator-only.ts";

/** `system.content.listChanges`, over the catalogues of the registered content owners. */
export function listChanges(registered: readonly ServerModule[]) {
  return defineCapability({
    id: "system.content.listChanges",
    kind: "query",
    ...ADMINISTRATOR_ONLY,
    description:
      "List what publishing a content version would change: each content entry of its owner whose wording in the version differs from the live version's, with both wordings, in catalogue order, and the live version's number (null with none, when the defaults are live). The confirmation before publishing shows it. Unpaged: an owner's catalogue is fixed in code, so the list is bounded. Fails with not_found for a version that doesn't exist or was discarded, or whose owner isn't registered. Administrators only.",
    input: z.strictObject({ version: versionId }),
    output: z.object({
      version: versionOutput,
      liveVersion: z.number().int().nullable().meta({
        description: "The number of the owner's live version; null while it has none.",
      }),
      items: z.array(changeOutput),
    }),
    async handler(ctx, request) {
      const row = await findVersion(ctx, request.version);
      const content = ownerContent(registered, row);
      const live = await liveVersionOf(ctx, row.owner);
      return {
        version: presented(row, live?.id ?? null),
        liveVersion: live?.number ?? null,
        items: await changesOf(ctx, content, row.id, live?.id ?? null),
      };
    },
  });
}
