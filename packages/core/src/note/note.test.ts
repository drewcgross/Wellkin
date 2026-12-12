import { describe, expect, test } from "vitest";
import { NOTE_MAX_LENGTH, normalizeNote, noteFits } from "../../index.ts";

describe("normalizeNote", () => {
  test("trims, and an empty or blank note is no note", () => {
    expect(normalizeNote("  felt rested \n")).toBe("felt rested");
    expect(normalizeNote("   ")).toBeNull();
    expect(normalizeNote("")).toBeNull();
    expect(normalizeNote(undefined)).toBeNull();
    expect(normalizeNote(null)).toBeNull();
  });
});

describe("noteFits", () => {
  test("allows 500 characters counted as code points, after trimming", () => {
    expect(NOTE_MAX_LENGTH).toBe(500);
    expect(noteFits(` ${"🙂".repeat(500)} `)).toBe(true);
    expect(noteFits("a".repeat(501))).toBe(false);
    expect(noteFits(null)).toBe(true);
  });
});
