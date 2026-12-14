// Module stories may not spell out colours (theme gate), so they compare against what a token
// utility resolves to in the rendered theme instead.

/** The computed `color` of an element carrying the given text-colour utility, e.g. `text-text-strong`. */
export function tokenTextColour(utility: string): string {
  const probe = document.createElement("span");
  probe.className = utility;
  document.body.append(probe);
  const colour = getComputedStyle(probe).color;
  probe.remove();
  return colour;
}
