import { delay, http } from "msw";
import type { SetupWorker } from "msw/browser";

/**
 * How long every mocked API response waits, in milliseconds, unless a story sets the
 * `responseDelay` parameter (0 opts out). A mock that answers instantly hides the loading and
 * refetch ordering a real network produces: PR #154's dark-module flash passed locally and failed
 * in CI. Twice the smallest wait that reproduced it on every run (5 ms, 15 of 15); well inside
 * testing-library's 1000 ms `findBy` timeout. Fixed, never msw's random `delay()`, so a story runs the same each time.
 */
export const STORY_RESPONSE_DELAY_MS = 10;

let waitMs = STORY_RESPONSE_DELAY_MS;

// Matches every API request and returns no response, so the request falls through to the
// handler that answers it, after the wait.
const responseDelay = http.all("/api/*", async () => {
  if (waitMs > 0) await delay(waitMs);
});

const patched = new WeakSet<SetupWorker>();

/**
 * Makes `worker` wait `ms` before each mocked API response for the current story. msw tries the
 * most recently added handlers first, so every `use()` (a story's beforeEach, or its play
 * function) puts the wait back in front of the handlers it adds.
 */
export function delayResponses(worker: SetupWorker, ms: number) {
  waitMs = ms;
  if (!patched.has(worker)) {
    patched.add(worker);
    const use = worker.use;
    worker.use = (...handlers) => {
      use(...handlers);
      use(responseDelay);
    };
  }
  worker.use(responseDelay);
}
