// Section 3's Avoid stories share this: the app frame's rail lists only Home and the wellness
// modules, so an illustration of something wrongly in the rail adds that entry to the drawn rail,
// shaped exactly like the real ones.
import type { LucideIcon } from "lucide-react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";

/**
 * Adds an entry reading `label` to the end of the `rail` the frame drew, a copy of one of its
 * entries that isn't current, with `icon` in place of that entry's. Returns the new link.
 */
export function addRailEntry(
  rail: HTMLElement,
  { label, icon: Icon, to }: { label: string; icon: LucideIcon; to: string },
): HTMLAnchorElement {
  const model = [...rail.querySelectorAll("li")].find(
    (item) => item.querySelector("[aria-current]") === null,
  );
  if (model === undefined) throw new Error("The rail has no entry that isn't current");
  const entry = model.cloneNode(true);
  if (!(entry instanceof HTMLLIElement)) throw new Error("A rail entry is a list item");
  const link = entry.querySelector("a");
  const name = entry.querySelector("span");
  const glyph = entry.querySelector("svg");
  if (link === null || name === null || glyph === null) {
    throw new Error("A rail entry is a link holding an icon and its name");
  }
  link.setAttribute("href", to);
  name.textContent = label;
  const holder = document.createElement("span");
  const root = createRoot(holder);
  flushSync(() => root.render(<Icon aria-hidden size={24} />));
  const drawn = holder.querySelector("svg");
  if (drawn === null) throw new Error("The icon drew no svg");
  glyph.replaceWith(drawn.cloneNode(true));
  root.unmount();
  model.parentElement?.append(entry);
  return link;
}
