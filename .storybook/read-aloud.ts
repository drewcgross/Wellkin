/**
 * The text a screen reader reads from `element`: its text content less whatever is hidden from
 * assistive technology (`aria-hidden`), with runs of whitespace collapsed. Visually hidden text
 * (sr-only) is read, so it stays.
 */
export function readAloud(element: Element): string {
  const copy = element.cloneNode(true);
  if (!(copy instanceof Element)) throw new Error("An element's clone is an element");
  for (const hidden of copy.querySelectorAll("[aria-hidden='true']")) hidden.remove();
  return (copy.textContent ?? "").replaceAll(/\s+/g, " ").trim();
}
