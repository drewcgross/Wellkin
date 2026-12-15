import { useEffect, useEffectEvent } from "react";
import type { RenderedText } from "./page-editor.tsx";
import { LABELS, MOST_TEXT, normalized, PAGE_EDITOR_UI } from "./text-on-page.ts";

// Every event a control can act on, down to the press: a menu opens on pointerdown.
const BLOCKED = ["pointerdown", "pointerup", "mousedown", "mouseup", "click", "dblclick"] as const;

const inEditor = (target: EventTarget | null) =>
  target instanceof Element && target.closest(`[${PAGE_EDITOR_UI}]`) !== null;

/** The texts an element shows as a whole: its own text when short, and its labels. */
function textsOf(element: Element): string[] {
  const texts = LABELS.flatMap((label) => {
    const value = element.getAttribute(label);
    return value ? [normalized(value)] : [];
  });
  const own = normalized(element.textContent ?? "");
  return own.length <= MOST_TEXT ? [own, ...texts] : texts;
}

/**
 * The content entry whose text is the clicked element's, or the closest enclosing element's
 * (an icon inside a button picks the button's label). When two keys render the same text, the
 * one owned by `preferred` wins, so a pick lands on the dock's owner where it can.
 */
export function keyAt(target: Element, rendered: RenderedText, preferred: string): string | null {
  for (let element: Element | null = target; element && element !== document.body; ) {
    const texts = new Set(textsOf(element).filter((text) => text !== ""));
    const keys = [...rendered]
      .filter(([, outputs]) => [...outputs].some((output) => texts.has(normalized(output))))
      .map(([key]) => key);
    const key = keys.find((found) => found.startsWith(`${preferred}.`)) ?? keys[0];
    if (key !== undefined) return key;
    element = element.parentElement;
  }
  return null;
}

/**
 * While `picking`, a click on the page selects the text under it instead of acting: the page
 * never sees the press, so no button, link or menu runs. The page editor's own UI works as
 * usual. Escape stops picking.
 */
export function usePickFromPage(
  picking: boolean,
  { onPick, onCancel }: { onPick: (target: Element) => void; onCancel: () => void },
) {
  const pick = useEffectEvent(onPick);
  const cancel = useEffectEvent(onCancel);
  useEffect(() => {
    if (!picking) return undefined;
    const block = (event: Event) => {
      if (inEditor(event.target)) return;
      event.preventDefault();
      event.stopPropagation();
      if (event.type === "click" && event.target instanceof Element) {
        pick(event.target);
      }
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") cancel();
    };
    // On the window, capturing: ahead of React's listener on the root and every page handler.
    for (const type of BLOCKED) window.addEventListener(type, block, true);
    window.addEventListener("keydown", escape);
    document.body.style.cursor = "crosshair";
    return () => {
      for (const type of BLOCKED) window.removeEventListener(type, block, true);
      window.removeEventListener("keydown", escape);
      document.body.style.cursor = "";
    };
  }, [picking]);
}
