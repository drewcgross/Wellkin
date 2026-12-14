// Deterministic randomness for seed builders (spec #21 "Seed"): the same seed always yields the
// same data, on every platform. Never for anything that must be unpredictable.

/** Mulberry32: a small, fast PRNG; plenty for plausible noise, and the same on every platform. */
export function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = state;
    mixed = Math.imul(mixed ^ (mixed >>> 15), mixed | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4_294_967_296;
  };
}

/** A UUIDv7 stamped with `at`, its random bits drawn from `random`. */
export function seededUuidV7(at: Date, random: () => number): string {
  const hex = (digits: number) =>
    Array.from({ length: digits }, () => Math.floor(random() * 16).toString(16)).join("");
  const millis = at.getTime().toString(16).padStart(12, "0");
  const variant = (8 + Math.floor(random() * 4)).toString(16);
  return `${millis.slice(0, 8)}-${millis.slice(8)}-7${hex(3)}-${variant}${hex(3)}-${hex(12)}`;
}
