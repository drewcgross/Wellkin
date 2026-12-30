import { userEvent } from "storybook/test";

/**
 * Hovers `element` so that `pnpm shoot` shows it hovered. A play's pointer events are synthetic:
 * they run the element's handlers but don't apply CSS `:hover`, so a shot of `userEvent.hover`
 * alone shows no hover style. This also marks the element with `data-shoot-hover`, and
 * `pnpm shoot` (scripts/shoot.ts) moves the real mouse onto the marked element just before it
 * takes the shot. Use it in a play that ends in a hover state, then assert what the hover changes
 * in the DOM, if anything; the hover style itself shows only in the shot.
 */
export async function hoverForShot(element: Element): Promise<void> {
  element.setAttribute("data-shoot-hover", "");
  await userEvent.hover(element);
}
