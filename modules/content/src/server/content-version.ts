import { CapabilityError, ErrorCode } from "@wellkin/core";
import { type CapabilityContext, contentOwners, type ServerModule } from "@wellkin/core/server";
import { and, eq, isNull, sql } from "drizzle-orm";
import { z } from "zod";
import { DESCRIPTION_MAX, StoredVersionState, VersionState } from "../version-terms.ts";
import { liveVersion, version } from "./schema.ts";

// How the version capabilities name, find and present one content version (ADR 0010).

export type VersionRow = typeof version.$inferSelect;

/** The input field naming a content owner. */
export const ownerField = z.string().min(1).meta({
  description:
    "A content owner id from `system.content.listOwners`: `core`, `modules.<id>` or `system.<id>`.",
});

/** The input field naming one content version. */
export const versionId = z.uuid().meta({ description: "The content version's id." });

/** A draft's description as input: trimmed, and blank means none. */
export const descriptionField = z
  .string()
  .trim()
  .max(DESCRIPTION_MAX)
  .nullable()
  .transform((value) => (value === "" ? null : value))
  .meta({
    description: `What the version is for, up to ${DESCRIPTION_MAX} characters; null or blank for none.`,
  });

export const versionOutput = z.object({
  id: z.string(),
  owner: z.string().meta({ description: "The content owner id." }),
  number: z
    .number()
    .int()
    .meta({ description: "Counts up per owner from 1; never given to a second version." }),
  description: z.string().nullable(),
  state: z.enum(Object.values(VersionState)).meta({
    description:
      "`draft`: can change; `live`: the owner's published wording; `past`: published before, can be made live again.",
  }),
});
export type VersionOutput = z.infer<typeof versionOutput>;

/** `row` as administrators see it: a published version is live while its owner's pointer names it. */
export function presented(row: VersionRow, liveId: string | null): VersionOutput {
  return {
    id: row.id,
    owner: row.owner,
    number: row.number,
    description: row.description,
    state: stateOf(row, liveId),
  };
}

function stateOf(row: VersionRow, liveId: string | null): VersionState {
  if (row.state === StoredVersionState.Draft) return VersionState.Draft;
  return row.id === liveId ? VersionState.Live : VersionState.Past;
}

/**
 * Serializes the changes to `owner`'s versions that must not interleave, until the transaction
 * ends: numbering a new draft, and moving or copying from the live version.
 */
export async function lockOwner(ctx: CapabilityContext, owner: string): Promise<void> {
  await ctx.db.execute(
    sql`SELECT pg_advisory_xact_lock(hashtext(${`sys_content.version:${owner}`}))`,
  );
}

/** `owner`'s live version, or null while it has none. */
export async function liveVersionOf(
  ctx: CapabilityContext,
  owner: string,
): Promise<VersionRow | null> {
  const [row] = await ctx.db
    .select({ version })
    .from(liveVersion)
    .innerJoin(version, eq(version.id, liveVersion.versionId))
    .where(eq(liveVersion.owner, owner));
  return row?.version ?? null;
}

/** `not_found` unless `owner` is a content owner of the registered modules: dark owners are hidden. */
export function assertOwner(registered: readonly ServerModule[], owner: string): void {
  if (!contentOwners(registered).some((listed) => listed.owner === owner)) {
    throw new CapabilityError(ErrorCode.NotFound, "No such content owner", { owner });
  }
}

/** The version `id`, or `not_found`: a discarded draft is gone. */
export async function findVersion(ctx: CapabilityContext, id: string): Promise<VersionRow> {
  const [row] = await ctx.db
    .select()
    .from(version)
    .where(and(eq(version.id, id), isNull(version.deletedAt)));
  if (!row) throw new CapabilityError(ErrorCode.NotFound, "No such content version", { id });
  return row;
}

/**
 * The draft `id`, locked until the transaction ends, so publishing it waits for an edit in
 * progress and an edit waits for a publish, then sees it published. `not_found` as
 * `findVersion`; a published version is read-only (`rule_violation` on `id`).
 */
export async function findDraft(ctx: CapabilityContext, id: string): Promise<VersionRow> {
  const [row] = await ctx.db
    .select()
    .from(version)
    .where(and(eq(version.id, id), isNull(version.deletedAt)))
    .for("update");
  if (!row) throw new CapabilityError(ErrorCode.NotFound, "No such content version", { id });
  if (row.state !== StoredVersionState.Draft) {
    throw new CapabilityError(ErrorCode.RuleViolation, "A published version never changes", {
      violations: [{ field: "id", rule: VersionRule.Published }],
    });
  }
  return row;
}

/**
 * Makes version `id` `owner`'s live version. The one write that changes what users see; its
 * history row records who made the version live. Call under `lockOwner`.
 */
export async function moveLivePointer(
  ctx: CapabilityContext,
  owner: string,
  id: string,
): Promise<void> {
  const now = ctx.clock.now();
  await ctx.db
    .insert(liveVersion)
    .values({ id: ctx.ids.next(), owner, versionId: id, createdAt: now, updatedAt: now })
    .onConflictDoUpdate({ target: liveVersion.owner, set: { versionId: id, updatedAt: now } });
}

export const VersionRule = {
  /** The version has been published, so it is read-only. */
  Published: "published",
  /** The version is a draft: publishing, not Make live, makes it live. */
  Draft: "draft",
  /** The version is already its owner's live version. */
  Live: "live",
} as const;
