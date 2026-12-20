/**
 * A gate for a story file's mocked responses: a handler awaits `arrived()`, and the play calls
 * `release()` once it has seen what shows while the response is on its way. Make one per file; each
 * story that holds a response calls `hold()` in its `beforeEach` to start with a closed gate.
 */
export function heldResponse() {
  let gate = Promise.withResolvers<void>();
  return {
    hold: () => {
      gate = Promise.withResolvers<void>();
    },
    arrived: () => gate.promise,
    release: () => gate.resolve(),
  };
}
