import type { Clock } from "../time/clock.ts";

/**
 * A UUIDv7 for a new entity, made where it is created, e.g. by the SPA for an idempotent create:
 * a retry sends the same id. Uses Web Crypto, so it runs in the browser and on the server.
 */
export function newEntityId(clock: Clock): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  const millis = clock.now().getTime();
  for (let index = 0; index < 6; index += 1) {
    bytes[index] = Math.floor(millis / 2 ** (8 * (5 - index))) % 256;
  }
  bytes[6] = 0x70 | ((bytes[6] ?? 0) & 0x0f); // version 7
  bytes[8] = 0x80 | ((bytes[8] ?? 0) & 0x3f); // RFC 9562 variant
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
