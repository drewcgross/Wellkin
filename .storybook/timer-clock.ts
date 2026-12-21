/**
 * Timers longer than this are what a story controls; shorter ones (animations, testing-library's
 * polling and its 1000 ms `findBy` timeout) keep running in real time.
 */
const HELD_ABOVE_MS = 1000;

/**
 * A clock a story moves forward itself, so it checks a product timeout (a toast's auto-dismiss)
 * without sleeping through it. Install it in the story's play and call `restore` when the play
 * ends. While installed, `setTimeout` calls longer than a second wait for `advanceBy` instead of
 * the wall clock.
 */
export function timerClock() {
  const realSetTimeout = window.setTimeout;
  const realClearTimeout = window.clearTimeout;
  const held = new Map<number, { due: number; run: () => void }>();
  let now = 0;
  // Held ids are negative, so they never collide with the browser's own (always positive).
  let lastId = 0;

  // Reflect.set: the DOM and Node typings of the two functions disagree, so TypeScript rejects
  // assigning the DOM-shaped replacement; restore puts the real ones back the same way.
  Reflect.set(window, "setTimeout", (handler: TimerHandler, delay = 0, ...args: unknown[]) => {
    if (typeof handler !== "function" || delay <= HELD_ABOVE_MS) {
      return realSetTimeout(handler, delay, ...args);
    }
    lastId -= 1;
    held.set(lastId, { due: now + delay, run: () => handler(...args) });
    return lastId;
  });
  Reflect.set(window, "clearTimeout", (id?: number) => {
    if (id !== undefined && held.delete(id)) return;
    realClearTimeout(id);
  });

  return {
    /** Moves the clock forward, running in order every held timer that falls due. */
    advanceBy: (ms: number): void => {
      const until = now + ms;
      for (;;) {
        const next = [...held]
          .filter(([, timer]) => timer.due <= until)
          .toSorted(([, a], [, b]) => a.due - b.due)[0];
        if (!next) break;
        const [id, timer] = next;
        held.delete(id);
        now = timer.due;
        timer.run();
      }
      now = until;
    },
    restore: (): void => {
      Reflect.set(window, "setTimeout", realSetTimeout);
      Reflect.set(window, "clearTimeout", realClearTimeout);
    },
  };
}
