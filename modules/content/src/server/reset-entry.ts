import { defineCapability, type ServerModule } from "@wellkin/core/server";
import { z } from "zod";
import {
  defaultWording,
  entryOf,
  entryOutput,
  keyField,
  ownerContent,
  storeWording,
} from "./content-entry.ts";
import { assertDraft, findVersion, versionId } from "./content-version.ts";

/** `system.content.resetEntry`, over the catalogues of the registered content owners. */
export function resetEntry(registered: readonly ServerModule[]) {
  return defineCapability({
    id: "system.content.resetEntry",
    kind: "command",
    scope: "global",
    requiresAdministrator: true,
    description:
      "Remove a draft's customization of one content entry, so it has its default wording and follows later changes to the default; other versions are unaffected. An entry that isn't customized is left as it is. Fails with not_found for a version that doesn't exist or was discarded, an owner that isn't registered, or a key the owner doesn't have; with rule_violation on `id` (`published`) for a published version. Administrators only.",
    input: z.strictObject({ version: versionId, key: keyField }),
    output: z.object({ entry: entryOutput }),
    async handler(ctx, request) {
      const row = await findVersion(ctx, request.version);
      assertDraft(row);
      const content = ownerContent(registered, row);
      defaultWording(content, request.key);
      await storeWording(ctx, row.id, request.key, null);
      return { entry: entryOf(content, request.key, undefined) };
    },
  });
}
