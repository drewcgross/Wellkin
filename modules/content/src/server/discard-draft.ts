import { defineCapability, type ServerModule } from "@wellkin/core/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { assertOwner, findDraft, versionId } from "./content-version.ts";
import { version } from "./schema.ts";
import { ADMINISTRATOR_ONLY } from "./administrator-only.ts";

/** `system.content.discardDraft`, for the content owners of the registered modules. */
export function discardDraft(registered: readonly ServerModule[]) {
  return defineCapability({
    id: "system.content.discardDraft",
    kind: "command",
    ...ADMINISTRATOR_ONLY,
    description:
      "Discard a draft: it is no longer listed or editable, and its number is never given to another version. Fails with not_found for a version that doesn't exist or was already discarded, or whose owner isn't registered, and with rule_violation on `id` (`published`) for a published version, which is kept so it can be made live again. Administrators only.",
    input: z.strictObject({ id: versionId }),
    output: z.object({}),
    async handler(ctx, { id }) {
      assertOwner(registered, (await findDraft(ctx, id)).owner);
      const now = ctx.clock.now();
      await ctx.db
        .update(version)
        .set({ deletedAt: now, updatedAt: now })
        .where(eq(version.id, id));
      return {};
    },
  });
}
