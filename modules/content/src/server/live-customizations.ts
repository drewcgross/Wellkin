import { contentOwners, defineCapability, type ServerModule } from "@wellkin/core/server";
import { and, eq, inArray, isNull } from "drizzle-orm";
import { z } from "zod";
import { customizationOutput } from "./content-entry.ts";
import { customization, liveVersion } from "./schema.ts";

/**
 * `system.content.liveCustomizations`: the one content read for every user (ADR 0010). It is
 * user-scoped only so that any user may call it on themselves; it reads no user data.
 */
export function liveCustomizations(registered: readonly ServerModule[]) {
  return defineCapability({
    id: "system.content.liveCustomizations",
    kind: "query",
    description:
      "The wording administrators have published: every registered content owner's live customizations, each a content entry's key and its ICU wording, which replaces the default. Entries not listed use their default wording. Never includes a draft's wording. The app loads it once at startup, so a publish shows on the next load. Unpaged: bounded by the owners' catalogues, which are fixed in code. Available to every user.",
    input: z.strictObject({}),
    output: z.object({
      items: z.array(customizationOutput),
    }),
    async handler(ctx) {
      const owners = contentOwners(registered);
      const rows = await ctx.db
        .select({
          owner: liveVersion.owner,
          key: customization.key,
          wording: customization.wording,
        })
        .from(liveVersion)
        .innerJoin(customization, eq(customization.versionId, liveVersion.versionId))
        .where(
          and(
            inArray(
              liveVersion.owner,
              owners.map(({ owner }) => owner),
            ),
            isNull(customization.deletedAt),
          ),
        );
      // A key that has left its owner's catalogue shows nowhere, so it isn't sent.
      const catalogues = new Map(owners.map(({ owner, catalogue }) => [owner, catalogue]));
      return {
        items: rows
          .filter(({ owner, key }) => catalogues.get(owner)?.[key] !== undefined)
          .map(({ key, wording }) => ({ key, wording })),
      };
    },
  });
}
