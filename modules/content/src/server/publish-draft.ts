import { defineCapability, type ServerModule } from "@wellkin/core/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { StoredVersionState } from "../version-terms.ts";
import { changeOutput, changesOf } from "./content-changes.ts";
import { ownerContent } from "./content-entry.ts";
import {
  findDraft,
  liveVersionOf,
  lockOwner,
  presented,
  versionId,
  versionOutput,
} from "./content-version.ts";
import { liveVersion, version } from "./schema.ts";

/** `system.content.publishDraft`, for the content owners of the registered modules. */
export function publishDraft(registered: readonly ServerModule[]) {
  return defineCapability({
    id: "system.content.publishDraft",
    kind: "command",
    scope: "global",
    requiresAdministrator: true,
    description:
      "Publish a draft: it becomes its owner's live version, all its customizations at once, and never changes again. The previous live version becomes a past version; other owners are untouched. Publishes exactly the draft's own customizations, even if it started from an older live version: nothing is merged. Users see the new wording the next time they load the app. Returns the published version and the content entries whose wording changed, as `system.content.listChanges` listed them. Fails with not_found for a version that doesn't exist or was discarded, or whose owner isn't registered, and with rule_violation on `id` (`published`) for a version already published. Administrators only.",
    input: z.strictObject({ id: versionId }),
    output: z.object({ version: versionOutput, changes: z.array(changeOutput) }),
    async handler(ctx, { id }) {
      const draft = await findDraft(ctx, id);
      const content = ownerContent(registered, draft);
      await lockOwner(ctx, draft.owner);
      const live = await liveVersionOf(ctx, draft.owner);
      const changes = await changesOf(ctx, content, draft.id, live?.id ?? null);

      const now = ctx.clock.now();
      const [published] = await ctx.db
        .update(version)
        .set({ state: StoredVersionState.Published, publishedAt: now, updatedAt: now })
        .where(eq(version.id, id))
        .returning();
      if (!published) throw new Error(`Version ${id} vanished while it was published`);
      // The one write that changes what users see; its history row records who published.
      await ctx.db
        .insert(liveVersion)
        .values({
          id: ctx.ids.next(),
          owner: draft.owner,
          versionId: id,
          createdAt: now,
          updatedAt: now,
        })
        .onConflictDoUpdate({ target: liveVersion.owner, set: { versionId: id, updatedAt: now } });
      return { version: presented(published, published.id), changes };
    },
  });
}
