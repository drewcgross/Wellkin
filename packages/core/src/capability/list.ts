import { z } from "zod";
import { CapabilityError, ErrorCode } from "./result.ts";

// Lists (spec #21 "Capability layer"): newest first with an id tiebreak, an opaque cursor, a
// core-capped limit, and `{ items, nextCursor }` with no offset or totals.

/** The most items one list call returns; a larger `limit` is silently clamped to it. */
export const LIST_LIMIT_CAP = 100;
const DEFAULT_LIST_LIMIT = 50;

/** Where a list resumes: the last item's sort key (e.g. an ISO instant) and id. */
export interface CursorKey {
  sortKey: string;
  id: string;
}

const cursorKey = z.strictObject({ sortKey: z.string(), id: z.string() });

/** The list input fields every list capability shares; spread into its input object. */
export const listInputFields = {
  from: z.iso
    .datetime()
    .optional()
    .meta({ description: "Only items at or after this ISO UTC instant." }),
  to: z.iso.datetime().optional().meta({ description: "Only items before this ISO UTC instant." }),
  cursor: z
    .string()
    .optional()
    .meta({ description: "The `nextCursor` of the previous page; omit for the first page." }),
  limit: z
    .number()
    .int()
    .positive()
    .optional()
    .meta({
      description: `Items per page; defaults to ${DEFAULT_LIST_LIMIT}, capped at ${LIST_LIMIT_CAP}.`,
    }),
};

/** A list page's output schema around `item`. */
export function listOutput<T extends z.ZodType>(item: T) {
  return z.object({
    items: z.array(item),
    nextCursor: z
      .string()
      .nullable()
      .meta({ description: "Pass as `cursor` for the next page; null on the last page." }),
  });
}

export function encodeCursor(key: CursorKey): string {
  return Buffer.from(JSON.stringify(key)).toString("base64url");
}

/** The key a cursor encodes. A malformed cursor fails as `invalid_input` on `cursor`. */
export function decodeCursor(cursor: string): CursorKey {
  let decoded: unknown;
  try {
    decoded = JSON.parse(Buffer.from(cursor, "base64url").toString("utf8"));
  } catch {
    decoded = undefined;
  }
  const key = cursorKey.safeParse(decoded);
  if (!key.success) {
    throw new CapabilityError(ErrorCode.InvalidInput, "Malformed cursor", {
      issues: [{ code: "invalid_cursor", path: ["cursor"], message: "Malformed cursor" }],
    });
  }
  return key.data;
}

/** How many items to return for a requested `limit`. */
export function pageSize(limit: number | undefined): number {
  return Math.min(limit ?? DEFAULT_LIST_LIMIT, LIST_LIMIT_CAP);
}

/**
 * A page from rows fetched with `pageSize(limit) + 1`: the extra row only signals that another
 * page exists, and is not returned.
 */
export function pageOf<T>(
  rows: readonly T[],
  size: number,
  keyOf: (row: T) => CursorKey,
): { items: T[]; nextCursor: string | null } {
  const items = rows.slice(0, size);
  const last = items.at(-1);
  return {
    items,
    nextCursor: rows.length > size && last !== undefined ? encodeCursor(keyOf(last)) : null,
  };
}
