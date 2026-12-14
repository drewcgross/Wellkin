import { expect, test } from "vitest";
import { findThemeViolations } from "./check-theme-values.ts";

const rulesHit = (path: string, source: string) =>
  findThemeViolations(path, source).map((violation) => violation.rule);

test("token utilities pass", () => {
  expect(
    rulesHit(
      "packages/core/src/web/card.tsx",
      `<div className="bg-surface text-text-muted border-border text-sm/6 bg-selected/50 text-xs" />`,
    ),
  ).toEqual([]);
});

test.each([
  "bg-[#fff]",
  "text-[#20332F]",
  "border-[rgb(0,0,0)]",
  "fill-[oklch(0.5_0.1_150)]",
  "hover:bg-[hsl(150_50%_40%)]",
  "[color:red]",
  "[background-color:#000]",
])("rejects the arbitrary colour value %s", (className) => {
  expect(rulesHit("apps/web/src/a.tsx", `<p className="p-2 ${className}" />`)).toEqual([
    "arbitrary-colour",
  ]);
});

test.each(["text-primary/50", "text-text/80", "hover:text-on-primary/[0.6]"])(
  "rejects alpha on text %s",
  (className) => {
    expect(rulesHit("apps/web/src/a.tsx", `<p className="${className}" />`)).toEqual([
      "alpha-on-text",
    ]);
  },
);

test.each(["text-[11px]", "text-[0.7rem]", "md:text-[14.5px]", "text-[length:10px]"])(
  "rejects the arbitrary text size %s",
  (className) => {
    expect(rulesHit("apps/web/src/a.tsx", `<p className="${className}" />`)).toEqual([
      "arbitrary-text-size",
    ]);
  },
);

test("reports the line of each violation", () => {
  const source = `const a = "p-2";\nconst b = "bg-[#fff]";\n`;
  expect(findThemeViolations("apps/web/src/a.ts", source)).toEqual([
    { rule: "arbitrary-colour", line: 2, match: "bg-[#fff]" },
  ]);
});

test.each([
  ["modules/goals/web.tsx", `const style = { color: "#B3412E" };`],
  ["modules/goals/src/web/chart.tsx", `const stroke = "rgb(10, 20, 30)";`],
  ["modules/goals/src/web/goals.css", `:root { --wk-goal: var(--wk-primary); }`],
  ["modules/goals/src/web/goals.css", `@theme { --color-goal: oklch(0.5 0.1 150); }`],
])("rejects colour definitions in a module web package (%s)", (path, source) => {
  expect(rulesHit(path, source)).toContain("module-defines-colour");
});

test("allows colour literals outside module web packages and private fields in modules", () => {
  expect(rulesHit("packages/core/theme.css", `:root { --wk-bg: #f7f8f3; }`)).toEqual([]);
  expect(
    rulesHit("modules/goals/src/web/cache.ts", `class C { #face = 1; f() { return this.#face; } }`),
  ).toEqual([]);
});
