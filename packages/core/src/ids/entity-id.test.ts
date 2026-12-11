import { expect, test } from "vitest";
import { newEntityId } from "../../index.ts";
import { fixedClock } from "../../testing.ts";

const UUID_V7 = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

test("issues distinct UUIDv7s stamped with the clock's instant, without node:crypto", () => {
  const clock = fixedClock(new Date("2026-03-01T09:30:00Z"));

  const [first, second] = [newEntityId(clock), newEntityId(clock)];

  expect(first).toMatch(UUID_V7);
  // 2026-03-01T09:30:00Z is 0x019ca8bbb5c0 ms.
  expect(first.startsWith("019ca8bb-b5c0-7")).toBe(true);
  expect(first).not.toBe(second);
});
