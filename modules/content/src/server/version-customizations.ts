import { defineCapability, type ServerModule } from "@wellkin/core/server";
import { z } from "zod";
import { customizationOutput, customizationsOf, ownerContent } from "./content-entry.ts";
import {
  findVersion,
  liveVersionOf,
  presented,
  versionId,
  versionOutput,
} from "./content-version.ts";
import { ADMINISTRATOR_ONLY } from "./administrator-only.ts";

/**
 * `system.content.versionCustomizations`: one version's customizations, so an administrator's
 * client can replace its owner's live wording with them (preview, the page editor). Draft wording
 * reaches no one else: only this administrator read serves it.
 */
export function versionCustomizations(registered: readonly ServerModule[]) {
  return defineCapability({
    id: "system.content.versionCustomizations",
    kind: "query",
    ...ADMINISTRATOR_ONLY,
    description:
      "Get one content version's customizations: each customized content entry's key and its ICU wording, in catalogue order, with the version itself. Entries not listed use their default wording. Previewing a version replaces its owner's live customizations with these on the administrator's client only. Unpaged: bounded by the owner's catalogue, which is fixed in code; customizations of keys no longer in it are left out. Fails with not_found for a version that doesn't exist or was discarded, or whose owner isn't registered. Administrators only.",
    input: z.strictObject({ version: versionId }),
    output: z.object({
      version: versionOutput,
      items: z.array(customizationOutput),
    }),
    async handler(ctx, request) {
      const row = await findVersion(ctx, request.version);
      const content = ownerContent(registered, row);
      const live = await liveVersionOf(ctx, row.owner);
      const wordings = await customizationsOf(ctx, row.id);
      return {
        version: presented(row, live?.id ?? null),
        items: Object.keys(content.catalogue).flatMap((key) => {
          const wording = wordings.get(key);
          return wording === undefined ? [] : [{ key, wording }];
        }),
      };
    },
  });
}
