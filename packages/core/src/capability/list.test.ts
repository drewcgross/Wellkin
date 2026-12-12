import { describe, expect, test } from "vitest";
import { decodeCursor, encodeCursor, LIST_LIMIT_CAP, pageOf, pageSize } from "./list.ts";
import { CapabilityError } from "./result.ts";

function failureOf(run: () => unknown) {
  try {
    run();
  } catch (error) {
    if (error instanceof CapabilityError) return error.toFailure();
    throw error;
  }
  throw new Error("Expected a CapabilityError");
}

const keyOf = (row: { id: string; at: string }) => ({ sortKey: row.at, id: row.id });

const KEY = { sortKey: "2026-03-01T09:30:00.000Z", id: "019ca8bb-b5c0-7000-8000-000000000001" };

describe("cursors", () => {
  test("round-trip the sort key and id through an opaque base64url string", () => {
    const cursor = encodeCursor(KEY);

    expect(cursor).toMatch(/^[\w-]+$/);
    expect(decodeCursor(cursor)).toEqual(KEY);
  });

  test.each([
    ["not base64 json", "%%%"],
    ["json of the wrong shape", Buffer.from(JSON.stringify({ sortKey: 1 })).toString("base64url")],
  ])("a malformed cursor (%s) fails as invalid_input on the cursor field", (_, cursor) => {
    expect(failureOf(() => decodeCursor(cursor))).toMatchObject({
      code: "invalid_input",
      details: { issues: [{ path: ["cursor"] }] },
    });
  });
});

describe("pageSize", () => {
  test("defaults when absent and silently clamps an over-cap limit", () => {
    expect(pageSize(undefined)).toBe(50);
    expect(pageSize(3)).toBe(3);
    expect(pageSize(LIST_LIMIT_CAP + 1)).toBe(LIST_LIMIT_CAP);
  });
});

describe("pageOf", () => {
  const rows = [
    { id: "c", at: "3" },
    { id: "b", at: "2" },
    { id: "a", at: "1" },
  ];

  test("given one row beyond the page, returns the page and a cursor after its last item", () => {
    const page = pageOf(rows, 2, keyOf);

    expect(page.items).toEqual(rows.slice(0, 2));
    expect(page.nextCursor && decodeCursor(page.nextCursor)).toEqual({ sortKey: "2", id: "b" });
  });

  test("given no row beyond the page, has no next cursor", () => {
    expect(pageOf(rows, 3, keyOf)).toEqual({ items: rows, nextCursor: null });
  });
});
