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
])("defines %s once in :root as %s", async (token, value) => {
  const css = await buildWithTheme([]);
  const rootBlock = css.match(/:root\s*\{[^}]*color-scheme: light;[^}]*\}/)?.[0] ?? "";
  const definitions = [...rootBlock.matchAll(new RegExp(`\\s${token}:\\s*([^;]+);`, "g"))].map(
    (match) => match[1],
  );
  expect(definitions).toEqual([value]);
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
