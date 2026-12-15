import { defineCapability, type ServerModule } from "@wellkin/core/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import {
  assertOwner,
  descriptionField,
  findDraft,
  presented,
  versionId,
  versionOutput,
} from "./content-version.ts";
import { version } from "./schema.ts";
import { ADMINISTRATOR_ONLY } from "./administrator-only.ts";

/** `system.content.describeDraft`, for the content owners of the registered modules. */
export function describeDraft(registered: readonly ServerModule[]) {
  return defineCapability({
    id: "system.content.describeDraft",
    kind: "command",
    ...ADMINISTRATOR_ONLY,
    description:
      "Change a draft's description; null or blank clears it. The last change wins. Fails with not_found for a version that doesn't exist or was discarded, or whose owner isn't registered, and with rule_violation on `id` (`published`) for a published version, which never changes. Administrators only.",
    input: z.strictObject({ id: versionId, description: descriptionField }),
    output: versionOutput,
    async handler(ctx, { id, description }) {
      const row = await findDraft(ctx, id);
      assertOwner(registered, row.owner);
      if (row.description === description) return presented(row, null);
      const [updated] = await ctx.db
        .update(version)
        .set({ description, updatedAt: ctx.clock.now() })
        .where(eq(version.id, id))
        .returning();
      if (!updated) throw new Error(`Version ${id} vanished while it was described`);
      return presented(updated, null);
    },
  });
}
