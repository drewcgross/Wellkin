import { CapabilityError, ErrorCode } from "@wellkin/core";
import type { CapabilityContext } from "@wellkin/core/server";
import { and, asc, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { checkReferenceUrl, ReferenceLinkRule } from "../reference-links.ts";
import { exercise, referenceLink, type ReferenceLinkRow } from "./schema.ts";

// How Training's capabilities read and write reference links. A link has no owner of its own:
// it is the exercise's, so the exercise decides who sees it and who changes it.

type User = CapabilityContext<"user">;
/** A user-scoped or a global (administrator) capability's context. */
type EitherScope = CapabilityContext;

/** A reference link as the capabilities return it. */
export const referenceLinkOutput = z.object({
  id: z.uuid(),
  url: z.string().meta({
    description:
      "An https address. A site Wellkin no longer allows may still be stored: show it as text, not as a link.",
  }),
  label: z.string().nullable().meta({ description: "What the user calls it; null for none." }),
  version: z.number().int().meta({ description: "For editReferenceLink's expectedVersion." }),
});
export type ReferenceLink = z.infer<typeof referenceLinkOutput>;

export const linkOf = ({ id, url, label, version }: ReferenceLinkRow): ReferenceLink => ({
  id,
  url,
  label,
  version,
});

/**
 * The address to store, or a `rule_violation` on `url`: blank, or not an allowed https link to one
 * video. `kept`, the address a link being changed has now, may stay as it is.
 */
export function storedUrl(typed: string | undefined, kept?: string): string {
  const checked =
    typed === undefined ? { rule: ReferenceLinkRule.Required } : checkReferenceUrl(typed, kept);
  if ("rule" in checked) {
    throw new CapabilityError(ErrorCode.RuleViolation, "Not an address a link can have", {
      violations: [{ field: "url", rule: checked.rule }],
    });
  }
  return checked.url;
}

/** The exercise's links, in the order added. */
export function linksOf(ctx: EitherScope, exerciseId: string): Promise<ReferenceLinkRow[]> {
  return ctx.db
    .select()
    .from(referenceLink)
    .where(and(eq(referenceLink.exerciseId, exerciseId), isNull(referenceLink.deletedAt)))
    .orderBy(asc(referenceLink.createdAt), asc(referenceLink.id));
}

/**
 * Link `id` on one of the user's own exercises, removed ones included, or `not_found`: a link on
 * a system exercise or another user's is not theirs to change, and reads like a missing one.
 */
export async function findOwnLink(ctx: User, id: string): Promise<ReferenceLinkRow> {
  const [row] = await ctx.db
    .select({ link: referenceLink })
    .from(referenceLink)
    .innerJoin(exercise, eq(exercise.id, referenceLink.exerciseId))
    .where(
      and(eq(referenceLink.id, id), eq(exercise.ownerId, ctx.userId), isNull(exercise.deletedAt)),
    );
  if (!row) throw new CapabilityError(ErrorCode.NotFound, "No such reference link", { id });
  return row.link;
}

/**
 * Link `id` on a system exercise, removed ones included, or `not_found`: a link on a user's own
 * exercise is never an administrator's to change (ADR 0012), and reads like a missing one.
 */
export async function findSystemLink(ctx: EitherScope, id: string): Promise<ReferenceLinkRow> {
  const [row] = await ctx.db
    .select({ link: referenceLink })
    .from(referenceLink)
    .innerJoin(exercise, eq(exercise.id, referenceLink.exerciseId))
    .where(and(eq(referenceLink.id, id), isNull(exercise.ownerId), isNull(exercise.deletedAt)));
  if (!row) throw new CapabilityError(ErrorCode.NotFound, "No such reference link", { id });
  return row.link;
}

/**
 * Puts a copy of each of `from`'s links on `to`, in the same order, as new links: removing one
 * at the source later leaves the copy's. The caller has checked the user may read `from`.
 */
export async function copyReferenceLinks(ctx: User, from: string, to: string): Promise<void> {
  const links = await linksOf(ctx, from);
  if (links.length === 0) return;
  const now = ctx.clock.now();
  await ctx.db.insert(referenceLink).values(
    links.map(({ url, label }, index) => {
      // A millisecond apart, so the copy lists them in the source's order.
      const at = new Date(now.getTime() + index);
      return { id: ctx.ids.next(), exerciseId: to, url, label, createdAt: at, updatedAt: at };
    }),
  );
}
