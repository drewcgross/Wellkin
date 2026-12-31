import { fileURLToPath } from "node:url";
import { compile } from "@tailwindcss/node";
import { expect, test } from "vitest";

const coreRoot = fileURLToPath(new URL("../../", import.meta.url));

// Compiles the public theme entrypoint the way an app stylesheet would, then builds the
// given utility classes, so tests observe only the CSS a consumer receives.
async function buildWithTheme(candidates: string[]): Promise<string> {
  const compiler = await compile('@import "./theme.css";', {
    base: coreRoot,
    onDependency: () => {},
  });
  return compiler.build(candidates);
}

test("colour utilities resolve to the semantic --wk-* tokens", async () => {
  const css = await buildWithTheme(["bg-primary", "text-text-muted", "border-border-strong"]);
  expect(css).toContain("background-color: var(--wk-primary)");
  expect(css).toContain("color: var(--wk-text-muted)");
  expect(css).toContain("border-color: var(--wk-border-strong)");
});

test("Evergreen reaches components only through semantic utilities", async () => {
  const css = await buildWithTheme([
    "text-text-strong",
    "bg-brand-surface",
    "text-on-brand-surface",
  ]);
  expect(css).toContain("color: var(--wk-text-strong)");
  expect(css).toContain("background-color: var(--wk-brand-surface)");
  expect(css).toContain("color: var(--wk-on-brand-surface)");
  expect(css).not.toMatch(/--(?:wk|color)-evergreen/);
});

test("the default Tailwind palette is wiped", async () => {
  const css = await buildWithTheme(["bg-white", "text-black", "bg-gray-500", "text-red-600"]);
  expect(css).not.toMatch(/\.(bg-white|text-black|bg-gray-500|text-red-600)\b/);
});

// Values from spec #21 "Theming and accessibility".
test.each([
  ["--wk-bg", "#f7f8f3"],
  ["--wk-surface", "#ffffff"],
  ["--wk-text", "#20332f"],
  ["--wk-text-muted", "#60736f"],
  ["--wk-text-strong", "#163b38"],
  ["--wk-primary", "#247a65"],
  ["--wk-primary-hover", "#1e6654"],
  ["--wk-on-primary", "#ffffff"],
  ["--wk-brand-surface", "#163b38"],
  ["--wk-on-brand-surface", "#ffffff"],
  ["--wk-error-on-brand-surface", "#ffb4a2"],
  ["--wk-border", "#dde5df"],
  ["--wk-border-strong", "#7e8f8a"],
  ["--wk-focus", "#247a65"],
  ["--wk-selected", "#b8e6ce"],
  ["--wk-error", "#b3412e"],
  ["--wk-error-subtle", "#fbebe7"],
  ["--wk-success", "#1f6e4e"],
  ["--wk-success-subtle", "#e3f3ea"],
  ["--wk-warning", "#8a5a0b"],
  ["--wk-warning-subtle", "#fcf1dc"],
  ["--wk-info", "#2e6c8c"],
  ["--wk-info-subtle", "#e5f1f7"],
  ["--wk-chart-series", "var(--wk-primary)"],
  ["--wk-chart-goal", "#8a5a0b"],
  ["--wk-chart-grid", "var(--wk-border)"],
  // Measured on the anatomy illustration (#242).
  ["--wk-figure-body", "#dfe2e1"],
  ["--wk-figure-outline", "#9aa3a1"],
  ["--wk-figure-neutral", "#c9cecd"],
  ["--wk-figure-secondary", "#81aea0"],
  ["--wk-figure-primary", "var(--wk-primary)"],
])("defines %s once in :root as %s", async (token, value) => {
  const css = await buildWithTheme([]);
  const rootBlock = css.match(/:root[^{]*\{[^}]*color-scheme: light;[^}]*\}/)?.[0] ?? "";
  const definitions = [...rootBlock.matchAll(new RegExp(`\\s${token}:\\s*([^;]+);`, "g"))].map(
    (match) => match[1],
  );
  expect(definitions).toEqual([value]);
});

// A dark brand card holding ordinary controls remaps the tokens they read.
test(".surface-brand-tokens remaps the controls' tokens onto the brand surface", async () => {
  const css = await buildWithTheme([]);
  const block = css.match(/\.surface-brand-tokens\s*\{[\s\S]*?\n\}/)?.[0] ?? "";
  expect(block).toMatch(/background(?:-color)?: var\(--wk-brand-surface\);/);
  expect(block).toContain("color: var(--wk-on-brand-surface);");
  expect(block).toContain("--wk-surface: var(--wk-brand-surface);");
  expect(block).toContain("--wk-text: var(--wk-on-brand-surface);");
  expect(block).toContain("--wk-primary: var(--wk-selected);");
  expect(block).toContain("--wk-error: var(--wk-error-on-brand-surface);");
  expect(block).not.toMatch(/#[0-9a-f]{3,8}\b/i);
});

// An invalid field in the card: its message is text, on the card's Evergreen.
test("error text on the brand surface passes contrast", () => {
  expect(contrast("#ffb4a2", "#163b38")).toBeGreaterThanOrEqual(4.5);
});

// What opens in place inside such a card, such as a menu, keeps the page's own colours.
test(".surface-page defines the page's tokens again", async () => {
  const css = await buildWithTheme([]);
  expect(css).toMatch(
    /:root,\s*\.surface-page\s*\{[^}]*--wk-surface: #ffffff;[^}]*--wk-text: #20332f;/,
  );
});

// WCAG relative luminance of a #rrggbb colour.
function luminance(hex: string): number {
  const channel = (at: number) => {
    const c = Number.parseInt(hex.slice(at, at + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}

// WCAG contrast ratio of two #rrggbb colours.
function contrast(a: string, b: string): number {
  const high = Math.max(luminance(a), luminance(b));
  const low = Math.min(luminance(a), luminance(b));
  return (high + 0.05) / (low + 0.05);
}

// The figure's states as #242 measured and accepted them: primary stands out from both, and
// secondary, mostly told apart by hue, is still lighter than primary and darker than neutral.
test("a figure's primary, secondary and neutral regions stay distinguishable", async () => {
  const css = await buildWithTheme([]);
  const value = (token: string): string => {
    const found = css.match(new RegExp(`\\s${token}:\\s*([^;]+);`))?.[1] ?? "";
    const alias = found.match(/^var\((--[\w-]+)\)$/)?.[1];
    return alias ? value(alias) : found;
  };
  const primary = value("--wk-figure-primary");
  const secondary = value("--wk-figure-secondary");
  const neutral = value("--wk-figure-neutral");
  expect(contrast(primary, neutral)).toBeGreaterThanOrEqual(3.2);
  expect(contrast(primary, secondary)).toBeGreaterThanOrEqual(2);
  expect(contrast(secondary, neutral)).toBeGreaterThanOrEqual(1.5);
});

test("figure colour utilities resolve to the --wk-figure-* tokens", async () => {
  const css = await buildWithTheme(["fill-figure-primary", "stroke-figure-outline"]);
  expect(css).toContain("fill: var(--wk-figure-primary)");
  expect(css).toContain("stroke: var(--wk-figure-outline)");
});

test("headings use Nunito Sans and body text Inter", async () => {
  const css = await buildWithTheme(["font-heading", "font-body"]);
  expect(css).toMatch(/--wk-font-heading:\s*"Nunito Sans Variable"/);
  expect(css).toMatch(/--wk-font-body:\s*"Inter Variable"/);
  expect(css).toContain("font-family: var(--wk-font-heading)");
  expect(css).toContain("font-family: var(--wk-font-body)");
});

test("body text is 16px with line-height 1.5 and headings 1.25", async () => {
  const css = await buildWithTheme([]);
  expect(css).toMatch(/body\s*\{[^}]*font-size:\s*1rem;[^}]*line-height:\s*1\.5;/);
  expect(css).toMatch(/h6\s*\{[^}]*line-height:\s*1\.25;/);
});

test("the theme is light only", async () => {
  const css = await buildWithTheme([]);
  expect(css).toContain("color-scheme: light");
  expect(css).not.toMatch(/prefers-color-scheme|data-theme|\.dark\b/);
});

test("one global focus ring, recoloured inside .surface-brand", async () => {
  const css = await buildWithTheme([]);
  const focusRules = css.match(/:focus-visible\s*\{[^}]*\}/g) ?? [];
  expect(focusRules).toHaveLength(1);
  expect(focusRules[0]).toContain("outline: 2px solid var(--wk-focus)");
  expect(focusRules[0]).toContain("outline-offset: 2px");
  expect(css).toMatch(/\.surface-brand\s*\{\s*--wk-focus:\s*#b8e6ce;\s*\}/);
});

test("reduced motion turns off animation and transition everywhere", async () => {
  const css = await buildWithTheme([]);
  const block =
    css.match(/@media \(prefers-reduced-motion: reduce\)\s*\{[\s\S]*?\}\s*\}/)?.[0] ?? "";
  expect(block).toMatch(/animation-duration: 0\.01ms !important/);
  expect(block).toMatch(/transition-duration: 0\.01ms !important/);
  expect(block).toMatch(/scroll-behavior: auto !important/);
});
