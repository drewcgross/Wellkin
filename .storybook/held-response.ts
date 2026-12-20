/**
 * A gate for a mocked response: a handler awaits `arrived`, and the play calls `release()` once
 * it has seen what shows while the response is on its way.
 */
export function heldResponse() {
  const { promise, resolve } = Promise.withResolvers<void>();
  return { arrived: promise, release: () => resolve() };
}
