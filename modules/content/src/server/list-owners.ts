import { contentOwners, defineCapability, type ServerModule } from "@wellkin/core/server";
import { and, count, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { StoredVersionState } from "../version-terms.ts";
import { liveVersion, version } from "./schema.ts";
import { ADMINISTRATOR_ONLY } from "./administrator-only.ts";

const listedOwner = z.object({
  owner: z.string().meta({
    description: "The owner id: `core`, `modules.<id>` or `system.<id>`.",
  }),
  name: z.string().meta({ description: "Key of the owner's display name in its catalogue." }),
  entries: z.number().int().meta({ description: "How many content entries the owner has." }),
  liveVersion: z
    .number()
    .int()
    .nullable()
    .meta({ description: "The number of the owner's live version; null while it has none." }),
  drafts: z.number().int().meta({ description: "How many drafts the owner has." }),
});

/** `system.content.listOwners` over the registered modules, which are the content owners. */
export function listOwners(registered: readonly ServerModule[]) {
  return defineCapability({
    id: "system.content.listOwners",
    kind: "query",
    ...ADMINISTRATOR_ONLY,
    description:
      "List every content owner (core, then each registered wellness and system module in registry order) with its content entry count, live version and number of drafts. A module that has gone dark is not listed. Administrators only.",
    input: z.strictObject({}),
    output: z.object({ items: z.array(listedOwner) }),
    async handler(ctx) {
      // One row per owner with drafts, dark owners included; the registry decides who is listed.
      const draftCounts = await ctx.db
        .select({ owner: version.owner, drafts: count() })
        .from(version)
        .where(and(eq(version.state, StoredVersionState.Draft), isNull(version.deletedAt)))
        .groupBy(version.owner);
      const draftsOf = new Map(draftCounts.map(({ owner, drafts }) => [owner, drafts]));
      const lives = await ctx.db
        .select({ owner: liveVersion.owner, number: version.number })
        .from(liveVersion)
        .innerJoin(version, eq(version.id, liveVersion.versionId));
      const liveOf = new Map(lives.map(({ owner, number }) => [owner, number]));
      return {
        items: contentOwners(registered).map(({ owner, name, catalogue }) => ({
          owner,
          name,
          entries: Object.keys(catalogue).length,
          liveVersion: liveOf.get(owner) ?? null,
          drafts: draftsOf.get(owner) ?? 0,
        })),
      };
    },
  });
}
