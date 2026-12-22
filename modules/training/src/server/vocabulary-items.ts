import { CapabilityError, ErrorCode, LOCALE, userText } from "@wellkin/core";
import { type CapabilityContext, expectedVersionField, staleVersion } from "@wellkin/core/server";
import { and, eq, max, ne, sql } from "drizzle-orm";
import { z } from "zod";
import { MAX_ITEM_NAME, NAME_TAKEN } from "../vocabulary/administered-vocabularies.ts";
import { activityCategory, equipment, family } from "./schema.ts";

// The vocabularies administrators maintain (ADR 0012): activity categories, equipment and
// exercise families. Items are added, renamed, retired and restored, never deleted, so every
// exercise that names one keeps it.

type Admin = CapabilityContext<"global">;

/** Which administrator-maintained vocabulary an item belongs to. */
export const Vocabulary = {
  ActivityCategory: "activityCategory",
  Equipment: "equipment",
  Family: "family",
} as const;
export type Vocabulary = (typeof Vocabulary)[keyof typeof Vocabulary];

const TABLES = {
  [Vocabulary.ActivityCategory]: activityCategory,
  [Vocabulary.Equipment]: equipment,
  [Vocabulary.Family]: family,
};

export const vocabularyField = z.enum(Vocabulary).meta({
  description:
    "activityCategory (how exercises are grouped in the library), equipment, or family (exercise family).",
});

export const itemIdField = z.uuid().meta({ description: "The vocabulary item's id." });

export const itemNameField = userText({ max: MAX_ITEM_NAME })
  .pipe(z.string())
  .meta({
    description: `1 to ${MAX_ITEM_NAME} characters; trimmed. Unique in its vocabulary, ignoring case, retired items included.`,
  });

export const expectedItemVersion = expectedVersionField("vocabulary item");

/** A vocabulary item as administrators see it. */
export const vocabularyItemAdminOutput = z.object({
  id: z.uuid(),
  name: z.string(),
  catalogueKey: z.string().nullable().meta({
    description: "The baseline catalogue key it was imported by; null for an administrator's own.",
  }),
  retired: z.boolean().meta({ description: "Retired: kept where used, not offered for new use." }),
  version: z.number().int(),
});
export type VocabularyItemAdmin = z.infer<typeof vocabularyItemAdminOutput>;

interface ItemRow {
  id: string;
  name: string;
  catalogueKey: string | null;
  version: number;
  retiredAt: Date | null;
}

export const itemOf = (row: ItemRow): VocabularyItemAdmin => ({
  id: row.id,
  name: row.name,
  catalogueKey: row.catalogueKey,
  retired: row.retiredAt !== null,
  version: row.version,
});

const collator = new Intl.Collator(LOCALE, { sensitivity: "base", numeric: true });

/** Every item of `vocabulary`, retired too: activity categories in position order, else by name. */
export async function itemsOf(ctx: Admin, vocabulary: Vocabulary): Promise<VocabularyItemAdmin[]> {
  if (vocabulary === Vocabulary.ActivityCategory) {
    const rows = await ctx.db
      .select()
      .from(activityCategory)
      .orderBy(activityCategory.position, activityCategory.name);
    return rows.map(itemOf);
  }
  const rows = await ctx.db.select().from(TABLES[vocabulary]);
  return rows.map(itemOf).toSorted((a, b) => collator.compare(a.name, b.name));
}

/** The item `id` of `vocabulary`, if there is one. */
export async function storedItem(
  ctx: Admin,
  vocabulary: Vocabulary,
  id: string,
): Promise<ItemRow | undefined> {
  const table = TABLES[vocabulary];
  const [row] = await ctx.db.select().from(table).where(eq(table.id, id));
  return row;
}

/** The item `id` of `vocabulary`, or `not_found`. */
export async function findItem(ctx: Admin, vocabulary: Vocabulary, id: string): Promise<ItemRow> {
  const row = await storedItem(ctx, vocabulary, id);
  if (!row) throw new CapabilityError(ErrorCode.NotFound, `No such ${vocabulary}`, { id });
  return row;
}

/** Fails with `rule_violation` on `name` when another item of `vocabulary` has `name`. */
export async function assertNameFree(
  ctx: Admin,
  vocabulary: Vocabulary,
  name: string,
  except?: string,
): Promise<void> {
  const table = TABLES[vocabulary];
  const [taken] = await ctx.db
    .select({ id: table.id })
    .from(table)
    .where(
      and(
        sql`lower(${table.name}) = lower(${name})`,
        except === undefined ? undefined : ne(table.id, except),
      ),
    )
    .limit(1);
  if (taken) {
    throw new CapabilityError(ErrorCode.RuleViolation, "Another item has this name", {
      violations: [{ field: "name", rule: NAME_TAKEN }],
    });
  }
}

/** Stores a new item; an activity category goes after the others. Undefined if `id` is taken. */
export async function insertItem(
  ctx: Admin,
  vocabulary: Vocabulary,
  { id, name }: { id: string; name: string },
): Promise<ItemRow | undefined> {
  const now = ctx.clock.now();
  const values = { id, name, createdAt: now, updatedAt: now };
  if (vocabulary === Vocabulary.ActivityCategory) {
    const [last] = await ctx.db
      .select({ position: max(activityCategory.position) })
      .from(activityCategory);
    const [row] = await ctx.db
      .insert(activityCategory)
      .values({ ...values, position: (last?.position ?? -1) + 1 })
      .onConflictDoNothing()
      .returning();
    return row;
  }
  const [row] = await ctx.db
    .insert(TABLES[vocabulary])
    .values(values)
    .onConflictDoNothing()
    .returning();
  return row;
}

/**
 * Changes the item `id` of `vocabulary` as `change` says, if it is at `expectedVersion`, bumping
 * its version; `not_found` or `conflict` otherwise.
 */
export async function changeItem(
  ctx: Admin,
  vocabulary: Vocabulary,
  { id, expectedVersion }: { id: string; expectedVersion: number },
  change: { name?: string; retiredAt?: Date | null },
): Promise<VocabularyItemAdmin> {
  const table = TABLES[vocabulary];
  const [row] = await ctx.db
    .update(table)
    .set({ ...change, version: sql`${table.version} + 1`, updatedAt: ctx.clock.now() })
    .where(and(eq(table.id, id), eq(table.version, expectedVersion)))
    .returning();
  if (row) return itemOf(row);
  const current = await findItem(ctx, vocabulary, id);
  throw staleVersion("vocabulary item", current.version);
}
