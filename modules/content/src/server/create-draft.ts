import { CapabilityError, ErrorCode } from "@wellkin/core";
import {
  CreateOutcome,
  defineCapability,
  outcome,
  type ServerModule,
  type Transaction,
} from "@wellkin/core/server";
import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { StoredVersionState } from "../version-state.ts";
import {
  assertOwner,
  descriptionField,
  ownerField,
  presented,
  type VersionRow,
  versionOutput,
} from "./content-version.ts";
import { version } from "./schema.ts";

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
    scope: "global",
    requiresAdministrator: true,
    description:
      "Create a draft content version for a content owner, with an optional description. It takes the owner's next version number, never one used before, even by a discarded draft. With no live version it starts with no customizations, so every content entry has its default wording. Several drafts can exist for one owner. Idempotent on its id: a retry with the same input returns the stored draft (outcome `replayed`); a different input under the same id fails with conflict. Fails with not_found for an owner that isn't registered. Administrators only.",
    input,
    output: versionOutput,
    async handler(ctx, request) {
      const description = request.description ?? null;
      const existing = await findById(ctx.db, request.id);
      if (existing) return replayOrConflict(existing, request.owner, description);
      assertOwner(registered, request.owner);

      // Serializes creates for one owner, so two never take the same number.
      await ctx.db.execute(
        sql`SELECT pg_advisory_xact_lock(hashtext(${`sys_content.version:${request.owner}`}))`,
      );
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
      if (inserted) return outcome(CreateOutcome.Created, presented(inserted));
      // A concurrent call stored this id first.
      const raced = await findById(ctx.db, request.id);
      if (!raced) throw new Error(`Version ${request.id} conflicted on insert for no known reason`);
      return replayOrConflict(raced, request.owner, description);
    },
  });
}

async function findById(db: Transaction, id: string) {
  const [row] = await db.select().from(version).where(eq(version.id, id));
  return row;
}

function replayOrConflict(row: VersionRow, owner: string, description: string | null) {
  if (row.owner !== owner || row.description !== description || row.deletedAt !== null) {
    throw new CapabilityError(ErrorCode.Conflict, "A different version already has this id");
  }
  return outcome(CreateOutcome.Replayed, presented(row));
}
