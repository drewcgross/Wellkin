// Theme gate: keeps colours and text sizes on the --wk-* tokens (spec #21 "Theming and
// accessibility", issue #17). Arbitrary Tailwind values would bypass the tokens, the 12px text
// floor and the "no opacity on text" rule, so they are rejected rather than reviewed.
// Usage: node scripts/check-theme-values.ts [file...]   (no files: every tracked source file)
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

export type ThemeRule =
  | "arbitrary-colour"
  | "alpha-on-text"
  | "arbitrary-text-size"
  | "module-defines-colour";

export interface ThemeViolation {
  rule: ThemeRule;
  line: number;
  match: string;
}

const COLOUR_FUNCTION = String.raw`(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(`;
const COLOUR_PROPERTY = String.raw`(?:color|background|background-color|border-color|fill|stroke|outline-color|accent-color|caret-color)`;
// Tailwind's text-size scale; `text-sm/6` is a size/line-height pair, not alpha.
const TEXT_SIZE = String.raw`(?:xs|sm|base|lg|\d*xl)`;
const CLASS_START = String.raw`(?<![\w-])(?:[\w-]+:)*`;

const CLASS_RULES: ReadonlyArray<{ rule: ThemeRule; pattern: RegExp }> = [
  {
    rule: "arbitrary-colour",
    pattern: new RegExp(
      String.raw`${CLASS_START}(?:[\w-]+-\[(?:color:)?(?:#|${COLOUR_FUNCTION})[^\]\s]*\]|\[${COLOUR_PROPERTY}:[^\]\s]+\])`,
      "g",
    ),
  },
  {
    rule: "alpha-on-text",
    pattern: new RegExp(
      String.raw`${CLASS_START}text-(?!${TEXT_SIZE}\/)[a-z][\w-]*\/[\w.[\]]+`,
      "g",
    ),
  },
  {
    rule: "arbitrary-text-size",
    pattern: new RegExp(String.raw`${CLASS_START}text-\[(?:length:)?\d*\.?\d+(?:px|r?em)\]`, "g"),
  },
];

// Module /web packages use token utilities only (spec #21): no colour literals, no token or
// Tailwind colour definitions. A hex colour counts only in value position (after a quote, `:`,
// `(`, `,` or `[`), so private class fields such as `#face` do not match.
const MODULE_COLOUR = new RegExp(
  String.raw`(?<=["'\x60(\[,:]\s*)#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b|(?<![\w-])${COLOUR_FUNCTION}|--(?:wk|color)-[\w-]+\s*:|@theme\b`,
  "g",
);
const MODULE_WEB_PATH = /^modules\/[^/]+\/(?:web\.[cm]?[jt]sx?$|src\/web\/)/;

export function findThemeViolations(path: string, source: string): ThemeViolation[] {
  const rules = MODULE_WEB_PATH.test(path)
    ? [...CLASS_RULES, { rule: "module-defines-colour" as const, pattern: MODULE_COLOUR }]
    : CLASS_RULES;
  const violations: ThemeViolation[] = [];
  source.split("\n").forEach((text, index) => {
    for (const { rule, pattern } of rules) {
      for (const match of text.matchAll(pattern)) {
        violations.push({ rule, line: index + 1, match: match[0] });
      }
    }
  });
  return violations;
}

const SCANNED = /^(?:apps|packages|modules)\/.*\.(?:[cm]?[jt]sx?|css|html|mdx)$/;

function trackedFiles(): string[] {
  return execFileSync("git", ["ls-files"], { encoding: "utf8" }).split("\n");
}

function main(args: string[]): number {
  const files = (args.length > 0 ? args : trackedFiles())
    .map((file) => file.replaceAll("\\", "/"))
    .map((file) => file.replace(`${process.cwd().replaceAll("\\", "/")}/`, ""))
    .filter((file) => SCANNED.test(file));
  let failures = 0;
  for (const file of files) {
    for (const { rule, line, match } of findThemeViolations(file, readFileSync(file, "utf8"))) {
      process.stderr.write(`${file}:${line}: ${rule}: ${match}\n`);
      failures += 1;
    }
  }
  if (failures > 0) {
    process.stderr.write(
      `Theme check: ${failures} off-token value(s). Use --wk-* token utilities.\n`,
    );
  }
  return failures > 0 ? 1 : 0;
}

if (import.meta.main) process.exitCode = main(process.argv.slice(2));
