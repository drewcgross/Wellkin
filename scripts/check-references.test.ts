import { expect, test } from "vitest";
import { findBrokenLinks, findReferenceViolations } from "./check-references.ts";

const rulesHit = (source: string) => findReferenceViolations(source).map(({ rule }) => rule);

test("citations a reader can open pass", () => {
  expect(
    rulesHit(
      [
        "// A goal on a derived measurement works like one on a recorded measurement (ADR 0007).",
        "// The dev toolbar never ships (spec #21, issue #17).",
        "// Requirements change, so the limit lives in one place.",
      ].join("\n"),
    ),
  ).toEqual([]);
});

test.each([
  ["// Requirements §4 scenario 4: a backdated entry", ["section-sign", "requirements-doc"]],
  ["// (requirements §6: decided in UX)", ["section-sign", "requirements-doc"]],
  [
    "// The agreed starting catalogue (requirements BIO-002).",
    ["requirement-id", "requirements-doc"],
  ],
  ["// Missing input is never assumed (BIO-017).", ["requirement-id"]],
  ["// See the requirements doc for the list.", ["requirements-doc"]],
  ["// docs/requirements/BIOMETRICS_REQUIREMENTS.md", ["requirements-doc"]],
])("rejects %s", (source, rules) => {
  expect(rulesHit(source).toSorted()).toEqual(rules.toSorted());
});

test("reports the line of each citation", () => {
  expect(findReferenceViolations("ok\n// see §4\n").map(({ line }) => line)).toEqual([2]);
});

const tree = new Set(["docs/adr/0001-goals.md", "docs/reference/shot.png", "GLOSSARY.md"]);
const brokenIn = (file: string, source: string) =>
  findBrokenLinks(file, source, (path) => tree.has(path.replaceAll("\\", "/"))).map(
    ({ target }) => target,
  );

test("relative links to files that exist pass", () => {
  expect(
    brokenIn(
      "docs/adr/README.md",
      "[Goals](0001-goals.md#context), ![shot](../reference/shot.png), [g](/GLOSSARY.md), [web](https://example.com), [top](#top)",
    ),
  ).toEqual([]);
});

test("a link to a missing file is broken, with its line", () => {
  expect(findBrokenLinks("docs/a.md", "ok\n[Notes](NOTES.md)\n", (path) => tree.has(path))).toEqual(
    [{ line: 2, target: "NOTES.md" }],
  );
});

test("links inside code spans and fences are not checked", () => {
  expect(brokenIn("docs/a.md", "`[x](gone.md)`\n```\n[y](gone.md)\n```\n")).toEqual([]);
});
