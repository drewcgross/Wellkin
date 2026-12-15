import { CapabilityError, ErrorCode } from "@wellkin/core";
import { type CapabilityContext, contentOwners, type ServerModule } from "@wellkin/core/server";
import { and, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { StoredVersionState, VersionState } from "../version-state.ts";
import { version } from "./schema.ts";

// How the version capabilities name, find and present one content version (ADR 0010).

export type VersionRow = typeof version.$inferSelect;

/** The input field naming a content owner. */
export const ownerField = z.string().min(1).meta({
  description:
    "A content owner id from `system.content.listOwners`: `core`, `modules.<id>` or `system.<id>`.",
});

/** The input field naming one content version. */
export const versionId = z.uuid().meta({ description: "The content version's id." });

/** The longest description a version may have, in characters. */
export const DESCRIPTION_MAX = 200;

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

// The live pointer doesn't exist yet, so a published version presents as past.
export function presented(row: VersionRow): VersionOutput {
  return {
    id: row.id,
    owner: row.owner,
    number: row.number,
    description: row.description,
    state: row.state === StoredVersionState.Draft ? VersionState.Draft : VersionState.Past,
  };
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

/** Only drafts change; a published version is read-only (`rule_violation` on `id`). */
export function assertDraft(row: VersionRow): void {
  if (row.state !== StoredVersionState.Draft) {
    throw new CapabilityError(ErrorCode.RuleViolation, "A published version never changes", {
      violations: [{ field: "id", rule: VersionRule.Published }],
    });
  }
}

export const VersionRule = {
  /** The version has been published, so it is read-only. */
  Published: "published",
} as const;
