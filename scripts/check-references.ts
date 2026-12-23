// Reference gate: code, tests and config cite only sources a reader can open (an issue, an ADR,
// the glossary). Requirements docs change and renumber as a feature evolves, so a citation of
// one (a section sign, a requirement ID, its path) goes stale; cite the issue or ADR instead.
// Markdown docs are checked for relative links to files that don't exist, so moving or deleting
// a doc or mockup can't leave a dangling link.
// Usage: node scripts/check-references.ts [file...]   (no files: every tracked file)
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";

export type ReferenceRule = "section-sign" | "requirement-id" | "requirements-doc";

export interface ReferenceViolation {
  rule: ReferenceRule;
  line: number;
  match: string;
}

const RULES: ReadonlyArray<{ rule: ReferenceRule; pattern: RegExp }> = [
  { rule: "section-sign", pattern: /§\s*\d[\w.]*/g },
  { rule: "requirement-id", pattern: /\bBIO-\d+\b/g },
  {
    rule: "requirements-doc",
    pattern:
      /\brequirements?\s+(?:doc(?:ument)?\b|§|BIO-)|docs\/requirements(?:\/\S*)?|\w*_REQUIREMENTS\.md/gi,
  },
];

export function findReferenceViolations(source: string): ReferenceViolation[] {
  const violations: ReferenceViolation[] = [];
  source.split("\n").forEach((text, index) => {
    for (const { rule, pattern } of RULES) {
      for (const match of text.matchAll(pattern)) {
        violations.push({ rule, line: index + 1, match: match[0] });
      }
    }
  });
  return violations;
}

export interface BrokenLink {
  line: number;
  target: string;
}

const LINK = /\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\)/g;

/** Relative Markdown links in `file` whose target `exists` rejects; code spans and fences are skipped. */
export function findBrokenLinks(
  file: string,
  source: string,
  exists: (path: string) => boolean,
): BrokenLink[] {
  const broken: BrokenLink[] = [];
  let fenced = false;
  source.split("\n").forEach((text, index) => {
    if (/^\s*(?:```|~~~)/.test(text)) fenced = !fenced;
    if (fenced) return;
    for (const match of text.replaceAll(/`[^`]*`/g, "").matchAll(LINK)) {
      const target = match[1] ?? "";
      const path = decodeURI(target.split("#")[0] ?? "");
      if (path === "" || /^[a-z][\w+.-]*:/i.test(target)) continue;
      const resolved = path.startsWith("/") ? path.slice(1) : join(dirname(file), path);
      if (!exists(resolved)) broken.push({ line: index + 1, target });
    }
  });
  return broken;
}

// Prose docs may discuss the requirements process; generated files are fixed at their source.
const SCANNED = /\.(?:[cm]?[jt]sx?|sql|jsonc?|css|html|mdx|ya?ml|sh)$/;
const SKIPPED =
  /^scripts\/check-references(?:\.test)?\.ts$|\.gen\.ts$|\/openapi\.json$|\/meta\/[^/]+\.json$/;

function trackedFiles(): string[] {
  return execFileSync("git", ["ls-files"], { encoding: "utf8" }).split("\n");
}

function main(args: string[]): number {
  const files = (args.length > 0 ? args : trackedFiles())
    .map((file) => file.replaceAll("\\", "/"))
    .map((file) => file.replace(`${process.cwd().replaceAll("\\", "/")}/`, ""))
    .filter((file) => file !== "" && existsSync(file));
  let failures = 0;
  let brokenLinks = 0;
  for (const file of files.filter((path) => path.endsWith(".md"))) {
    for (const { line, target } of findBrokenLinks(file, readFileSync(file, "utf8"), existsSync)) {
      process.stderr.write(`${file}:${line}: broken-link: ${target}\n`);
      brokenLinks += 1;
    }
  }
  for (const file of files.filter((path) => SCANNED.test(path) && !SKIPPED.test(path))) {
    for (const { rule, line, match } of findReferenceViolations(readFileSync(file, "utf8"))) {
      process.stderr.write(`${file}:${line}: ${rule}: ${match}\n`);
      failures += 1;
    }
  }
  if (failures > 0) {
    process.stderr.write(
      `Reference check: ${failures} citation(s) of a document outside the repo. Describe the behaviour itself, or cite an issue or ADR (CODING_STANDARDS: A comment explains why).\n`,
    );
  }
  if (brokenLinks > 0) {
    process.stderr.write(
      `Reference check: ${brokenLinks} Markdown link(s) to a file that doesn't exist. Fix the path, or drop the link if its target was deleted on purpose.\n`,
    );
  }
  return failures + brokenLinks > 0 ? 1 : 0;
}

if (import.meta.main) process.exitCode = main(process.argv.slice(2));
