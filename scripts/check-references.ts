// Reference gate: code, tests and config cite only sources a reader can open (an issue, an ADR,
// the glossary). The requirements docs that elaborate a spec stay out of git, so a citation of
// one (a section sign, a requirement ID, its path) points at nothing.
// Usage: node scripts/check-references.ts [file...]   (no files: every tracked file)
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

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
    .filter((file) => SCANNED.test(file) && !SKIPPED.test(file));
  let failures = 0;
  for (const file of files) {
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
  return failures > 0 ? 1 : 0;
}

if (import.meta.main) process.exitCode = main(process.argv.slice(2));
