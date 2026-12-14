import { describe, expect, test } from "vitest";
import { parseSeedArgs } from "./seed-args.ts";

const NOW = new Date("2026-03-01T09:30:00Z");

describe("parseSeedArgs", () => {
  test("no arguments seeds every persona anchored at now", () => {
    expect(parseSeedArgs([], NOW)).toEqual({ anchor: NOW });
  });

  test("--persona may repeat and --anchor fixes the anchor", () => {
    expect(
      parseSeedArgs(
        ["--persona", "edge", "--persona=sparse", "--anchor", "2025-01-02T03:04:05Z"],
        NOW,
      ),
    ).toEqual({ anchor: new Date("2025-01-02T03:04:05Z"), personas: ["edge", "sparse"] });
  });

  test("an unknown persona fails, naming the valid ones", () => {
    expect(() => parseSeedArgs(["--persona", "nobody"], NOW)).toThrow(
      'Unknown persona "nobody"; expected one of: new, sparse, long-history, imperial-far-tz, edge',
    );
  });

  test("an unparseable anchor fails", () => {
    expect(() => parseSeedArgs(["--anchor", "soon"], NOW)).toThrow('Invalid --anchor "soon"');
  });
});
