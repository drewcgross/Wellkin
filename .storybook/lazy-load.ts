/**
 * How long a story waits, in milliseconds, for a lazily loaded part to appear. The first load in
 * a run compiles the part on demand, which can outlast testing-library's 1000 ms `findBy` timeout.
 */
export const LAZY_LOAD_TIMEOUT_MS = 5000;
