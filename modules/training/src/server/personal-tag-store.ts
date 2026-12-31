import { CapabilityError, ErrorCode, userText } from "@wellkin/core";
import type { CapabilityContext } from "@wellkin/core/server";
import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { PERSONAL_TAG_NAME_MAX_LENGTH } from "../personal-tag-name.ts";
import { personalTag } from "./schema.ts";

type User = CapabilityContext<"user">;

/** How many personal tags one user may have; listPersonalTags lists them all, unpaged. */
export const MAX_PERSONAL_TAGS = 100;

/** A personal tag as the capabilities return it. */
export const personalTagOutput = z.object({
  id: z.uuid(),
  name: z.string(),
  version: z.number().int().meta({ description: "For renamePersonalTag's expectedVersion." }),
});

/** A personal tag's name as the user typed it: normalized, trimmed and checked. */
export const personalTagName = userText({ max: PERSONAL_TAG_NAME_MAX_LENGTH }).meta({
  description: `The tag's name: up to ${PERSONAL_TAG_NAME_MAX_LENGTH} characters, trimmed; required.`,
});

/** The name a tag must have, or a `rule_violation` on `name` when it is blank. */
export function requiredName(name: string | undefined): string {
  if (name === undefined) {
    throw new CapabilityError(ErrorCode.RuleViolation, "A personal tag needs a name", {
      violations: [{ field: "name", rule: "required" }],
    });
  }
  return name;
}

/** The user's tag named `name`, ignoring case, if they have one. */
export async function findTagNamed(ctx: User, name: string) {
  const [row] = await ctx.db
    .select()
    .from(personalTag)
    .where(
      and(eq(personalTag.ownerId, ctx.userId), sql`lower(${personalTag.name}) = lower(${name})`),
    );
  return row;
}

/**
 * Fails with rule_violation `too_many` on `name` when the user already has as many tags as they
 * may: a new one would be one too many.
 */
async function assertRoomForAnotherTag(ctx: User): Promise<void> {
  const [owned] = await ctx.db
    .select({ count: sql<number>`count(*)::int` })
    .from(personalTag)
    .where(eq(personalTag.ownerId, ctx.userId));
  if ((owned?.count ?? 0) >= MAX_PERSONAL_TAGS) {
    throw new CapabilityError(ErrorCode.RuleViolation, "Too many personal tags", {
      violations: [{ field: "name", rule: "too_many" }],
    });
  }
}

/**
 * The user's tag named `name`, ignoring case, to put on something: the one they have, or a new
 * one. Fails with rule_violation `too_many` on `name` when a new one would be one too many.
 */
export async function tagToPutOn(ctx: User, name: string) {
  const existing = await findTagNamed(ctx, name);
  if (existing) return existing;
  await assertRoomForAnotherTag(ctx);
  const now = ctx.clock.now();
  // A concurrent add of the same name may create it first: then the second finds it.
  await ctx.db
    .insert(personalTag)
    .values({ id: ctx.ids.next(), ownerId: ctx.userId, name, createdAt: now, updatedAt: now })
    .onConflictDoNothing();
  const tag = await findTagNamed(ctx, name);
  if (!tag) throw new Error("A personal tag just written can't be found");
  return tag;
}

/** The user's own tag `id`, or `not_found`: another user's is hidden like a missing one. */
export async function findOwnTag(ctx: User, id: string) {
  const [row] = await ctx.db
    .select()
    .from(personalTag)
    .where(and(eq(personalTag.id, id), eq(personalTag.ownerId, ctx.userId)));
  if (!row) throw new CapabilityError(ErrorCode.NotFound, "No such personal tag", { id });
  return row;
}
