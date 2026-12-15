import { defineCapability } from "@wellkin/core/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import {
  assertDraft,
  descriptionField,
  findVersion,
  presented,
  versionId,
  versionOutput,
} from "./content-version.ts";
import { version } from "./schema.ts";

export const describeDraft = defineCapability({
  id: "system.content.describeDraft",
  kind: "command",
  scope: "global",
  requiresAdministrator: true,
  description:
    "Change a draft's description; null or blank clears it. The last change wins. Fails with not_found for a version that doesn't exist or was discarded, and with rule_violation on `id` (`published`) for a published version, which never changes. Administrators only.",
  input: z.strictObject({ id: versionId, description: descriptionField }),
  output: versionOutput,
  async handler(ctx, { id, description }) {
    const row = await findVersion(ctx, id);
    assertDraft(row);
    if (row.description === description) return presented(row);
    const [updated] = await ctx.db
      .update(version)
      .set({ description, updatedAt: ctx.clock.now() })
      .where(eq(version.id, id))
      .returning();
    if (!updated) throw new Error(`Version ${id} vanished while it was described`);
    return presented(updated);
  },
});
