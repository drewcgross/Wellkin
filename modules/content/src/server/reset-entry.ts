import { defineCapability, type ServerModule } from "@wellkin/core/server";
import { z } from "zod";
import {
  defaultWording,
  entryOf,
  entryOutput,
  keyField,
  liveCustomizationsOf,
  ownerContent,
  storeWording,
} from "./content-entry.ts";
import { findDraft, versionId } from "./content-version.ts";
import { ADMINISTRATOR_ONLY } from "./administrator-only.ts";

/** `system.content.resetEntry`, over the catalogues of the registered content owners. */
export function resetEntry(registered: readonly ServerModule[]) {
  return defineCapability({
    id: "system.content.resetEntry",
    kind: "command",
    ...ADMINISTRATOR_ONLY,
    description:
      "Remove a draft's customization of one content entry, so it has its default wording and follows later changes to the default; other versions are unaffected. An entry that isn't customized is left as it is. Fails with not_found for a version that doesn't exist or was discarded, an owner that isn't registered, or a key the owner doesn't have; with rule_violation on `id` (`published`) for a published version. Administrators only.",
    input: z.strictObject({ version: versionId, key: keyField }),
    output: z.object({ entry: entryOutput }),
    async handler(ctx, request) {
      const row = await findDraft(ctx, request.version);
      const content = ownerContent(registered, row);
      defaultWording(content, request.key);
      await storeWording(ctx, row.id, request.key, null);
      const live = await liveCustomizationsOf(ctx, row.owner, request.key);
      return { entry: entryOf(content, request.key, undefined, live.get(request.key)) };
    },
  });
}
