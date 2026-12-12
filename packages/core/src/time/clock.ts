/** The source of the current instant. Behaviour that depends on "now" receives one. */
export interface Clock {
  now(): Date;
}

// The only place allowed to read the system time (Oxlint `wellkin/no-direct-clock`).
export const systemClock: Clock = { now: () => new Date() };

/** A clock frozen at `instant`; each call returns a fresh copy so callers cannot mutate it. */
export function fixedClock(instant: Date): Clock {
  const millis = instant.getTime();
  return { now: () => new Date(millis) };
}
