import { useEffect, useState } from "react";
import type { RenderedText } from "./page-editor.tsx";

/** Marks the page editor's own UI, which is never part of the page it edits. */
export const PAGE_EDITOR_UI = "data-page-editor";

// Text read aloud or shown in place of the element's content also counts as on the page.
const LABELS = ["aria-label", "title", "placeholder", "alt"] as const;
// An element with more text than this is a container: its own text is a composition of others.
const MOST_TEXT = 300;
const SCAN_EVERY_MS = 500;

export const normalized = (value: string) => value.replace(/\s+/g, " ").trim();

/** The texts an element shows as a whole: its own text when short, and its labels. */
export function textsOf(element: Element): string[] {
  const texts = LABELS.flatMap((label) => {
    const value = element.getAttribute(label);
    return value ? [normalized(value)] : [];
  });
  const own = normalized(element.textContent ?? "");
  return own.length <= MOST_TEXT ? [own, ...texts] : texts;
}

const outside = (node: Node) => !node.parentElement?.closest(`[${PAGE_EDITOR_UI}]`);

/** Every text the page shows now: each text node, each short element's text, and its labels. */
function textsOnPage(): Set<string> {
  const texts = new Set<string>();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    if (outside(node)) texts.add(normalized(node.textContent ?? ""));
  }
  for (const element of document.body.querySelectorAll("*")) {
    if (element.closest(`[${PAGE_EDITOR_UI}]`)) continue;
    const own = normalized(element.textContent ?? "");
    if (own.length <= MOST_TEXT) texts.add(own);
    for (const label of LABELS) {
      const value = element.getAttribute(label);
      if (value) texts.add(normalized(value));
    }
  }
  return texts;
}

/** Each rendered key whose text the page shows now, with that text. */
function keysOnPage(rendered: RenderedText): Map<string, string> {
  const texts = textsOnPage();
  const found = new Map<string, string>();
  for (const [key, outputs] of rendered) {
    const shown = [...outputs].find((output) => texts.has(normalized(output)));
    if (shown !== undefined) found.set(key, shown);
  }
  return found;
}

const sameKeys = (a: ReadonlyMap<string, string>, b: ReadonlyMap<string, string>) =>
  a.size === b.size && [...a].every(([key, shown]) => b.get(key) === shown);

/**
 * The content entries on the page, found by matching the text each key rendered against the
 * text the page shows, rescanned as the page changes. A key rendered but not shown (a closed
 * menu, a page left behind) isn't on the page.
 */
export function useTextOnPage(rendered: () => RenderedText): ReadonlyMap<string, string> {
  const [found, setFound] = useState<ReadonlyMap<string, string>>(() => new Map());
  useEffect(() => {
    const scan = () =>
      setFound((current) => {
        const next = keysOnPage(rendered());
        return sameKeys(current, next) ? current : next;
      });
    scan();
    const timer = setInterval(scan, SCAN_EVERY_MS);
    return () => clearInterval(timer);
  }, [rendered]);
  return found;
}
