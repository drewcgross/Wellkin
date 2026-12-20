// Avoid stories that the app can't draw itself share this: a play adds a piece drawn by real
// components to the screen the app drew, so the change looks exactly like the app's own parts.
import type { ReactNode } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";

/**
 * `node` drawn once and returned as a still copy, outside React, for a play to place on the
 * screen. It responds to nothing: it's only for the shot.
 */
export function drawn(node: ReactNode): Element {
  const holder = document.createElement("div");
  const root = createRoot(holder);
  flushSync(() => root.render(node));
  const copy = holder.firstElementChild?.cloneNode(true);
  root.unmount();
  if (!(copy instanceof Element)) throw new Error("It drew nothing");
  return copy;
}
