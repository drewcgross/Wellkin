import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterAll, beforeAll, expect, test } from "vitest";

// Runs the real Oxlint over a snippet with only `wellkin/fixed-control-label` on, as the lint gate
// does, and reports whether the rule flagged it.
const PLUGIN = resolve(import.meta.dirname, "oxlint-plugin-wellkin.mjs");
const OXLINT = resolve(import.meta.dirname, "../node_modules/oxlint/bin/oxlint");

let dir: string;
beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), "fixed-control-label-"));
  writeFileSync(
    join(dir, "oxlintrc.json"),
    JSON.stringify({
      plugins: [],
      jsPlugins: [PLUGIN],
      rules: { "wellkin/fixed-control-label": "error" },
    }),
  );
});
afterAll(() => rmSync(dir, { recursive: true, force: true }));

// Starting Oxlint is a process start, slow on Windows beside a full `pnpm check`.
const SPAWNS = { timeout: 20_000 };

let files = 0;
const flagged = (jsx: string): boolean => {
  const file = join(dir, `snippet-${(files += 1)}.tsx`);
  writeFileSync(file, `export const Snippet = () => (${jsx});\n`);
  const run = spawnSync(
    process.execPath,
    [OXLINT, "-c", join(dir, "oxlintrc.json"), "--format", "json", file],
    { encoding: "utf8" },
  );
  if (run.status !== 0 && run.status !== 1) throw new Error(run.stderr);
  return run.stdout.includes('"code": "wellkin(fixed-control-label)"');
};

test("a fixed catalogue label passes", SPAWNS, () => {
  expect(flagged(`<Button>{say(FILTERS)}</Button>`)).toBe(false);
});

test.each([
  ["a filled label", `<Button>{say({ key: "x.start", values: { name } })}</Button>`],
  ["a template literal", "<button>{`Start ${name}`}</button>"],
  [
    "a filled label nested in a span",
    `<a><span>{text({ key: "x.open", values: { name } })}</span></a>`,
  ],
])("%s is flagged", SPAWNS, (_, jsx) => {
  expect(flagged(jsx)).toBe(true);
});

// The exception: a button whose fixed label is followed by a count of the interaction's own state
// or scope, as "Filters (2)".
test("a button's fixed label with a state count suffix passes", SPAWNS, () => {
  expect(
    flagged(
      `<Button>{text(FILTERS)} <span aria-hidden>{text({ key: "core.filters.count", values: { count: on } })}</span></Button>`,
    ),
  ).toBe(false);
});

test.each([
  // A link's count describes its destination's content: it stays out of the label.
  [
    "on a link",
    `<NavLink>{say(INBOX)}{say({ key: "x.inbox.count", values: { count } })}</NavLink>`,
  ],
  [
    "without a fixed label before it",
    `<Button>{say({ key: "x.items.count", values: { count } })}</Button>`,
  ],
  [
    "before the fixed label",
    `<Button>{say({ key: "x.items.count", values: { count } })}{say(DELETE)}</Button>`,
  ],
  [
    "holding more than the count",
    `<Button>{say(SHOW)}{say({ key: "x.count", values: { count, name } })}</Button>`,
  ],
  [
    "whose key isn't a count",
    `<Button>{say(SHOW)}{say({ key: "x.items", values: { count } })}</Button>`,
  ],
])("a count suffix %s is flagged", SPAWNS, (_, jsx) => {
  expect(flagged(jsx)).toBe(true);
});
