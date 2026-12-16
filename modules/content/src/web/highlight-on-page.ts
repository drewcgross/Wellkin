import { useEffect } from "react";
import type { RenderedText } from "./page-editor.tsx";
import { normalized, PAGE_EDITOR_UI, textsOf } from "./text-on-page.ts";

/**
 * Marks the page's elements showing the content entry the page editor points at; the app's
 * stylesheet outlines them. An attribute, not a class: React leaves an attribute it never set.
 */
export const HIGHLIGHT = "data-content-highlight";

// The page renders again as it likes, so the marks are put back as often as the dock rescans.
const MARK_EVERY_MS = 500;

/**
 * Whether an element shows one of `texts`: as its text, or as a label standing in for text it
 * hasn't (an icon button's name, a field's placeholder). A label on an element showing other text
 * (tabs named for a screen reader by the page's title) is that text's name, not the text itself.
 */
function shows(element: Element, texts: ReadonlySet<string>): boolean {
  const own = normalized(element.textContent ?? "");
  if (own !== "") return texts.has(own);
  return textsOf(element).some((label) => label !== "" && texts.has(label));
}

/** The innermost elements outside the page editor showing one of `texts` as a whole. */
function elementsShowing(texts: ReadonlySet<string>): Element[] {
  const showing = [...document.body.querySelectorAll("*")].filter(
    (element) => !element.closest(`[${PAGE_EDITOR_UI}]`) && shows(element, texts),
  );
  return showing.filter(
    (element) => !showing.some((other) => other !== element && element.contains(other)),
  );
}

function unmarkAll() {
  for (const element of document.querySelectorAll(`[${HIGHLIGHT}]`)) {
    element.removeAttribute(HIGHLIGHT);
  }
}

/**
 * While `key` is set, outlines the page's text of that content entry: each element showing what
 * the key rendered. Clears the outline when `key` changes or the dock closes.
 */
export function useHighlightOnPage(key: string | null, rendered: () => RenderedText) {
  useEffect(() => {
    if (key === null) return undefined;
    const mark = () => {
      const texts = new Set([...(rendered().get(key) ?? [])].map(normalized));
      const showing = elementsShowing(texts);
      for (const element of document.querySelectorAll(`[${HIGHLIGHT}]`)) {
        if (!showing.includes(element)) element.removeAttribute(HIGHLIGHT);
      }
      for (const element of showing) element.setAttribute(HIGHLIGHT, "");
    };
    mark();
    const timer = setInterval(mark, MARK_EVERY_MS);
    return () => {
      clearInterval(timer);
      unmarkAll();
    };
  }, [key, rendered]);
}
