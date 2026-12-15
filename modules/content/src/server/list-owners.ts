import { contentOwners, defineCapability, type ServerModule } from "@wellkin/core/server";
import { z } from "zod";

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
    scope: "global",
    requiresAdministrator: true,
    description:
      "List every content owner (core, then each registered wellness and system module in registry order) with its content entry count, live version and number of drafts. A module that has gone dark is not listed. Administrators only.",
    input: z.strictObject({}),
    output: z.object({ items: z.array(listedOwner) }),
    handler: async () => ({
      items: contentOwners(registered).map(({ owner, name, catalogue }) => ({
        owner,
        name,
        entries: Object.keys(catalogue).length,
        // Content versions don't exist yet, so no owner has a live version or drafts.
        liveVersion: null,
        drafts: 0,
      })),
    }),
  });
}
