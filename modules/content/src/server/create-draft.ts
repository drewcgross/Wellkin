import { CapabilityError, ErrorCode } from "@wellkin/core";
import {
  type CapabilityContext,
  CreateOutcome,
  defineCapability,
  outcome,
  type ServerModule,
  type Transaction,
} from "@wellkin/core/server";
import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { StoredVersionState } from "../version-terms.ts";
import {
  assertOwner,
  descriptionField,
  liveVersionOf,
  lockOwner,
  ownerField,
  presented,
  type VersionRow,
  versionOutput,
} from "./content-version.ts";
import { customizationsOf } from "./content-entry.ts";
import { customization, version } from "./schema.ts";
import { ADMINISTRATOR_ONLY } from "./administrator-only.ts";

const input = z.strictObject({
  id: z.uuidv7().meta({
    description:
      "A UUIDv7 the client makes for the new draft. Retrying with the same id and input is safe: it creates the draft once.",
  }),
  owner: ownerField,
  description: descriptionField.optional(),
});

/** `system.content.createDraft`, for the content owners of the registered modules. */
export function createDraft(registered: readonly ServerModule[]) {
  return defineCapability({
    id: "system.content.createDraft",
    kind: "command",
    ...ADMINISTRATOR_ONLY,
    description:
      "Create a draft content version for a content owner, with an optional description. It takes the owner's next version number, never one used before, even by a discarded draft. It starts with the live version's customizations; with no live version it has none, so every content entry has its default wording. Several drafts can exist for one owner. Idempotent on its id: a retry with the same input returns the stored draft (outcome `replayed`); a different input under the same id fails with conflict. Fails with not_found for an owner that isn't registered. Administrators only.",
    input,
    output: versionOutput,
    async handler(ctx, request) {
      const description = request.description ?? null;
      const existing = await findById(ctx.db, request.id);
      if (existing) return replayOrConflict(ctx, existing, request.owner, description);
      assertOwner(registered, request.owner);

      // Two creates never take the same number, and the live version can't move mid-copy.
      await lockOwner(ctx, request.owner);
      // Discarded drafts count, so their numbers are never reused.
      const [last] = await ctx.db
        .select({ number: sql<number | null>`max(${version.number})` })
        .from(version)
        .where(eq(version.owner, request.owner));
      const now = ctx.clock.now();
      const [inserted] = await ctx.db
        .insert(version)
        .values({
          id: request.id,
          owner: request.owner,
          number: (last?.number ?? 0) + 1,
          description,
          state: StoredVersionState.Draft,
          createdAt: now,
          updatedAt: now,
        })
        .onConflictDoNothing({ target: version.id })
        .returning();
      if (inserted) {
        await copyLiveCustomizations(ctx, request.owner, inserted.id);
        return outcome(CreateOutcome.Created, presented(inserted, null));
      }
      // A concurrent call stored this id first.
      const raced = await findById(ctx.db, request.id);
      if (!raced) throw new Error(`Version ${request.id} conflicted on insert for no known reason`);
      return replayOrConflict(ctx, raced, request.owner, description);
    },
  });
}

async function findById(db: Transaction, id: string) {
  const [row] = await db.select().from(version).where(eq(version.id, id));
  return row;
}

/** Gives the new draft a copy of each of the live version's customizations, removed ones excluded. */
async function copyLiveCustomizations(ctx: CapabilityContext, owner: string, draftId: string) {
  const live = await liveVersionOf(ctx, owner);
  if (!live) return;
  const now = ctx.clock.now();
  const copies = [...(await customizationsOf(ctx, live.id))].map(([key, wording]) => ({
    id: ctx.ids.next(),
    versionId: draftId,
    key,
    wording,
    createdAt: now,
    updatedAt: now,
  }));
  if (copies.length > 0) await ctx.db.insert(customization).values(copies);
}

async function replayOrConflict(
  ctx: CapabilityContext,
  row: VersionRow,
  owner: string,
  description: string | null,
) {
  if (row.owner !== owner || row.description !== description || row.deletedAt !== null) {
    throw new CapabilityError(ErrorCode.Conflict, "A different version already has this id");
  }
  // The draft may have been published since it was created.
  const live = await liveVersionOf(ctx, owner);
  return outcome(CreateOutcome.Replayed, presented(row, live?.id ?? null));
}
