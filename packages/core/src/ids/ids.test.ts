import { describe, expect, test } from "vitest";
import { fixedClock, sequentialIds } from "../../testing.ts";
import { randomIds } from "./ids.ts";

const UUID_V7 = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe("sequentialIds", () => {
  test("encodes the clock's instant as the UUIDv7 timestamp and counts up", () => {
    const ids = sequentialIds(fixedClock(new Date("2026-03-01T09:30:00Z")));
    // 2026-03-01T09:30:00Z is 1772357400000 ms = 0x019ca8bbb5c0.
    expect([ids.next(), ids.next()]).toEqual([
      "019ca8bb-b5c0-7000-8000-000000000001",
      "019ca8bb-b5c0-7000-8000-000000000002",
    ]);
  });
});

describe("randomIds", () => {
  test("issues distinct UUIDv7s", () => {
    const [first, second] = [randomIds.next(), randomIds.next()];
    expect(first).toMatch(UUID_V7);
    expect(second).toMatch(UUID_V7);
    expect(first).not.toBe(second);
  });
});
