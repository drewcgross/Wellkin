import { CapabilityError, ErrorCode, LOCALE } from "@wellkin/core";
import { type CapabilityContext, defineCapability, staleVersion } from "@wellkin/core/server";
import { and, eq, inArray, isNull } from "drizzle-orm";
import { z } from "zod";
import { AvailabilityKind, EquipmentRule } from "../vocabulary/exercise-terms.ts";
import { type VocabularyItem, vocabularyItemOutput } from "./exercise-output.ts";
import { availableEquipment, equipment } from "./schema.ts";

// Available equipment (glossary, #239): one private list per user, read and changed only on that
// user's behalf, never another user's or an administrator's. Future routine and plan generation
// reads it through getAvailableEquipment, acting for the user.

type User = CapabilityContext<"user">;

const MAX_ITEMS = 500;

const availableOutput = z
  .discriminatedUnion("kind", [
    z.object({ kind: z.literal(AvailabilityKind.NotSetUp) }),
    z.object({ kind: z.literal(AvailabilityKind.None) }),
    z.object({
      kind: z.literal(AvailabilityKind.Items),
      items: z.array(vocabularyItemOutput).meta({
        description: "By name. Retired items stay listed, and still count as available.",
      }),
    }),
  ])
  .meta({
    description:
      "notSetUp: never set up, or cleared, so nothing is known. none: the user has no equipment. items: the equipment they can use, owned or not.",
  });

const output = z.object({
  available: availableOutput,
  version: z.number().int().nonnegative().meta({
    description: "0 until the user first saves; pass it back as expectedVersion.",
  }),
});
type Output = z.infer<typeof output>;

const collator = new Intl.Collator(LOCALE, { sensitivity: "base", numeric: true });
const byName = (a: VocabularyItem, b: VocabularyItem) => collator.compare(a.name, b.name);

const itemOf = (row: { id: string; name: string; retiredAt: Date | null }): VocabularyItem => ({
  id: row.id,
  name: row.name,
  retired: row.retiredAt !== null,
});

async function storedOf(ctx: User) {
  const [row] = await ctx.db
    .select()
    .from(availableEquipment)
    .where(eq(availableEquipment.userId, ctx.userId));
  return row;
}

async function outputOf(
  ctx: User,
  row: { equipment: string[] | null; version: number } | undefined,
): Promise<Output> {
  const version = row?.version ?? 0;
  const ids = row?.equipment ?? null;
  if (ids === null) return { available: { kind: AvailabilityKind.NotSetUp }, version };
  if (ids.length === 0) return { available: { kind: AvailabilityKind.None }, version };
  const rows = await ctx.db.select().from(equipment).where(inArray(equipment.id, ids));
  return {
    available: { kind: AvailabilityKind.Items, items: rows.map(itemOf).toSorted(byName) },
    version,
  };
}

export const getAvailableEquipment = defineCapability({
  id: "modules.training.getAvailableEquipment",
  kind: "query",
  description:
    "Get the user's available equipment: what they can use, whether they own it or not. Private to the user: only ever their own list. Never set up reads notSetUp with version 0.",
  input: z.strictObject({}),
  output,
  async handler(ctx) {
    return outputOf(ctx, await storedOf(ctx));
  },
});

export const setAvailableEquipment = defineCapability({
  id: "modules.training.setAvailableEquipment",
  kind: "command",
  description: `Replace the user's available equipment: notSetUp clears it, none says they have no equipment, items lists what they can use (up to ${MAX_ITEMS}, repeats ignored). Returns it as getAvailableEquipment does. Fails with conflict if expectedVersion is not the current version (0 before the first save), and with rule_violation on \`items\` for equipment that doesn't exist (\`unknown_equipment\`) or is retired and not already listed (\`retired_equipment\`).`,
  input: z.strictObject({
    available: z.discriminatedUnion("kind", [
      z.strictObject({ kind: z.literal(AvailabilityKind.NotSetUp) }),
      z.strictObject({ kind: z.literal(AvailabilityKind.None) }),
      z.strictObject({
        kind: z.literal(AvailabilityKind.Items),
        items: z
          .array(z.uuid())
          .min(1)
          .max(MAX_ITEMS)
          .meta({ description: "Equipment ids, from listEquipment or already listed." }),
      }),
    ]),
    expectedVersion: z.number().int().nonnegative().meta({
      description:
        "The list's `version` as last read (0 before the first save); a stale one fails with conflict.",
    }),
  }),
  output,
  async handler(ctx, { available, expectedVersion }) {
    const stored = await storedOf(ctx);
    const current = stored?.version ?? 0;
    if (current !== expectedVersion) throw staleVersion("available equipment", current);

    let ids: string[] | null = null;
    if (available.kind === AvailabilityKind.None) ids = [];
    if (available.kind === AvailabilityKind.Items) {
      ids = [...new Set(available.items)];
      await assertOffered(ctx, ids, stored?.equipment ?? []);
    }

    const now = ctx.clock.now();
    const written = stored
      ? await ctx.db
          .update(availableEquipment)
          .set({ equipment: ids, version: current + 1, updatedAt: now })
          .where(and(eq(availableEquipment.id, stored.id), eq(availableEquipment.version, current)))
          .returning()
      : await ctx.db
          .insert(availableEquipment)
          .values({
            id: ctx.ids.next(),
            userId: ctx.userId,
            equipment: ids,
            version: 1,
            createdAt: now,
            updatedAt: now,
          })
          .onConflictDoNothing({ target: availableEquipment.userId })
          .returning();
    const [row] = written;
    if (!row) throw staleVersion("available equipment", (await storedOf(ctx))?.version ?? 0);
    return outputOf(ctx, row);
  },
});

/** Fails unless every id is equipment, and every retired one was already listed. */
async function assertOffered(ctx: User, ids: readonly string[], listed: readonly string[]) {
  const rows = await ctx.db.select().from(equipment).where(inArray(equipment.id, ids));
  const found = new Map(rows.map((row) => [row.id, row]));
  const rule = ids.some((id) => !found.has(id))
    ? EquipmentRule.UnknownEquipment
    : ids.some((id) => found.get(id)?.retiredAt && !listed.includes(id))
      ? EquipmentRule.RetiredEquipment
      : null;
  if (rule) {
    throw new CapabilityError(ErrorCode.RuleViolation, "The equipment can't be listed", {
      violations: [{ field: "items", rule }],
    });
  }
}

export const listEquipment = defineCapability({
  id: "modules.training.listEquipment",
  kind: "query",
  description:
    "List the equipment a user can choose from, by name: every item not retired. Retired items stay where they are already used, marked retired, but are not offered.",
  input: z.strictObject({}),
  output: z.object({ items: z.array(vocabularyItemOutput) }),
  async handler(ctx) {
    const rows = await ctx.db.select().from(equipment).where(isNull(equipment.retiredAt));
    return { items: rows.map(itemOf).toSorted(byName) };
  },
});
