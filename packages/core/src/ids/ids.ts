import { randomUUIDv7 } from "node:crypto";
import type { Clock } from "../time/clock.ts";

/** Issues entity ids: UUIDv7, so ids sort by creation time. */
export interface IdGenerator {
  next(): string;
}

export const randomIds: IdGenerator = { next: () => randomUUIDv7() };

/**
 * Deterministic UUIDv7s for tests: the timestamp comes from `clock` and a per-generator
 * counter fills the random bits, so ids are unique and ordered within a generator.
 */
export function sequentialIds(clock: Clock): IdGenerator {
  let counter = 0;
  return {
    next() {
      counter += 1;
      const millis = clock.now().getTime().toString(16).padStart(12, "0");
      const sequence = counter.toString(16).padStart(12, "0");
      return `${millis.slice(0, 8)}-${millis.slice(8)}-7000-8000-${sequence}`;
    },
  };
}
