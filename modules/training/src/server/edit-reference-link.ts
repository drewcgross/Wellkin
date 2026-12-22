import { CapabilityError, ErrorCode } from "@wellkin/core";
import {
  assertVersion,
  type CapabilityContext,
  defineCapability,
  expectedVersionField,
  staleVersion,
} from "@wellkin/core/server";
import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { referenceLinkFields } from "../reference-links.ts";
import { findOwnLink, linkOf, referenceLinkOutput, storedUrl } from "./reference-link-store.ts";
import { referenceLink, type ReferenceLinkRow } from "./schema.ts";

const linkId = z.uuid().meta({ description: "The reference link's id." });

export const editReferenceLink = defineCapability({
  id: "modules.training.editReferenceLink",
  kind: "command",
  description:
    "Change a reference link on one of the user's own exercises: its address and label, both given in full (a label left out is cleared). Fails with not_found if the user has no such link, it was removed, or it is on a system exercise or another user's; with conflict if expectedVersion is not its current version; and with rule_violation on `url` as addReferenceLink does, except that the address the link already has is kept as it is, even a channel or playlist a new link couldn't have.",
  input: z.strictObject({
    id: linkId,
    ...referenceLinkFields,
    expectedVersion: expectedVersionField("reference link"),
  }),
  output: referenceLinkOutput,
  async handler(ctx, { id, expectedVersion, ...input }) {
    const stored = await findOwnLink(ctx, id);
    return editLink(ctx, stored, expectedVersion, {
      url: storedUrl(input.url, stored.url),
      label: input.label ?? null,
    });
  },
});

export const removeReferenceLink = defineCapability({
  id: "modules.training.removeReferenceLink",
  kind: "command",
  description:
    "Remove a reference link from one of the user's own exercises. Removing one already removed changes nothing. Fails with not_found if the user has no such link, or it is on a system exercise or another user's.",
  input: z.strictObject({ id: linkId }),
  output: z.object({ id: linkId }),
  async handler(ctx, { id }) {
    await removeLink(ctx, await findOwnLink(ctx, id));
    return { id };
  },
});

/**
 * Changes `stored`, a link the caller may change, to the address `url` (already checked) and
 * `label`, if it is at `expectedVersion`.
 */
export async function editLink(
  ctx: CapabilityContext,
  stored: ReferenceLinkRow,
  expectedVersion: number,
  { url, label }: { url: string; label: string | null },
) {
  const { id } = stored;
  if (stored.deletedAt !== null) {
    throw new CapabilityError(ErrorCode.NotFound, "No such reference link", { id });
  }
  assertVersion("reference link", stored, expectedVersion);
  const [updated] = await ctx.db
    .update(referenceLink)
    .set({
      url,
      label,
      version: sql`${referenceLink.version} + 1`,
      updatedAt: ctx.clock.now(),
    })
    .where(and(eq(referenceLink.id, id), eq(referenceLink.version, stored.version)))
    .returning();
  if (!updated) throw staleVersion("reference link", stored.version + 1);
  return linkOf(updated);
}

/** Removes `stored`, a link the caller may change; one already removed stays so. */
export async function removeLink(ctx: CapabilityContext, stored: ReferenceLinkRow) {
  if (stored.deletedAt !== null) return;
  const now = ctx.clock.now();
  await ctx.db
    .update(referenceLink)
    .set({ deletedAt: now, version: sql`${referenceLink.version} + 1`, updatedAt: now })
    .where(eq(referenceLink.id, stored.id));
}
