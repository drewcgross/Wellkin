import { defineCapability, type ServerModule } from "@wellkin/core/server";
import { z } from "zod";
import { changesOf } from "./content-changes.ts";
import { ownerContent } from "./content-entry.ts";
import {
  findVersion,
  liveVersionOf,
  presented,
  versionId,
  versionOutput,
} from "./content-version.ts";
import { ADMINISTRATOR_ONLY } from "./administrator-only.ts";

/** `system.content.changeSummary`, over the catalogues of the registered content owners. */
export function changeSummary(registered: readonly ServerModule[]) {
  return defineCapability({
    id: "system.content.changeSummary",
    kind: "query",
    ...ADMINISTRATOR_ONLY,
    description:
      "Sum up what publishing or making live a content version would change: the version, the live version's number (null with none, when the defaults are live), and how many content entries of its owner would show different wording. The confirmation before publishing or making live shows it. Fails with not_found for a version that doesn't exist or was discarded, or whose owner isn't registered. Administrators only.",
    input: z.strictObject({ version: versionId }),
    output: z.object({
      version: versionOutput,
      liveVersion: z.number().int().nullable().meta({
        description: "The number of the owner's live version; null while it has none.",
      }),
      changed: z.number().int().meta({
        description:
          "How many content entries' wording in the version differs from the live version's, as users would see it.",
      }),
    }),
    async handler(ctx, request) {
      const row = await findVersion(ctx, request.version);
      const content = ownerContent(registered, row);
      const live = await liveVersionOf(ctx, row.owner);
      return {
        version: presented(row, live?.id ?? null),
        liveVersion: live?.number ?? null,
        changed: (await changesOf(ctx, content, row.id, live?.id ?? null)).length,
      };
    },
  });
}
