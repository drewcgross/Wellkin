import { spyOn } from "storybook/test";

/** React Router's warning when two blockers are live at once: it asks only the last of them. */
const TWO_BLOCKERS = "A router only supports one blocker at a time";

const watchWarnings = () => spyOn(console, "warn");

/**
 * Watches for React Router's warning that two blockers were live at once, which it only logs. Make
 * one per file; each story that checks it calls `watch()` in its `beforeEach`, returning its result.
 */
export function blockerWarnings() {
  let warn: ReturnType<typeof watchWarnings> | undefined;
  return {
    watch: () => {
      warn = watchWarnings();
      return () => warn?.mockRestore();
    },
    /** Whether the warning was logged since the story began. */
    twoBlockersWarned: () =>
      warn?.mock.calls.some(([message]) => message === TWO_BLOCKERS) ?? false,
  };
}
