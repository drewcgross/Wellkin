import { useSyncExternalStore } from "react";

/**
 * Wide enough for a list's filters to open inline above it; narrower, they open in a sheet over
 * it. The same width at which list and detail stand side by side (`ListDetailLayout`).
 */
const WIDE = "(min-width: 48rem)";

const subscribe = (onChange: () => void) => {
  const query = window.matchMedia(WIDE);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};

/** Whether the screen is wide, kept current as it is resized or turned. */
export const useWideScreen = () =>
  useSyncExternalStore(subscribe, () => window.matchMedia(WIDE).matches);
