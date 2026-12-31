import { useState, useSyncExternalStore } from "react";

// Whether the pointer is pressed, followed while any field is on the page.
let isPressed = false;
const waiting = new Set<() => void>();

const press = (event: PointerEvent) => {
  if (event.button === 0) isPressed = true;
};
const release = () => {
  // The click comes after the release, in the same task.
  setTimeout(() => {
    isPressed = false;
    for (const tell of waiting) tell();
  });
};

/** Tells only of a release: a press changes nothing by itself. */
function subscribe(tell: () => void) {
  if (waiting.size === 0) {
    window.addEventListener("pointerdown", press, true);
    window.addEventListener("pointerup", release, true);
    window.addEventListener("pointercancel", release, true);
  }
  waiting.add(tell);
  return () => {
    waiting.delete(tell);
    if (waiting.size > 0) return;
    isPressed = false;
    window.removeEventListener("pointerdown", press, true);
    window.removeEventListener("pointerup", release, true);
    window.removeEventListener("pointercancel", release, true);
  };
}

/**
 * `value`, except that one that changes while the pointer is pressed waits for the click to land.
 * Pressing a button leaves the field before it, whose message then comes or goes: shown at once,
 * it would move the button from under the pointer.
 */
export function useAtRest<T>(value: T): T {
  const pressed = useSyncExternalStore(subscribe, () => isPressed);
  const [atRest, setAtRest] = useState(value);
  if (pressed) return atRest;
  if (atRest !== value) setAtRest(value);
  return value;
}
