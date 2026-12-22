import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, statSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, test } from "vitest";
import { covers, passAfter, readPass, workingTree, writePass } from "./check-pass.ts";

// A git hook runs these tests with GIT_INDEX_FILE and the like set for the outer checkout; left
// in place they would point the scratch repo's git at the outer index.
for (const key of Object.keys(process.env)) {
  if (key.startsWith("GIT_")) delete process.env[key];
}

let repo: string;
const git = (...args: string[]) => spawnSync("git", args, { cwd: repo, encoding: "utf8" });

beforeEach(() => {
  repo = mkdtempSync(join(tmpdir(), "check-pass-test-"));
  git("init", "--quiet");
  writeFileSync(join(repo, ".gitignore"), "ignored.txt\n");
  writeFileSync(join(repo, "tracked.ts"), "export const a = 1;\n");
  git("add", "--all");
  git("-c", "user.name=test", "-c", "user.email=test@example.com", "commit", "--quiet", "-m", "x");
});

afterEach(() => rmSync(repo, { recursive: true, force: true }));

// A test that takes the tree starts git several times. Alone each takes about 4s on Windows, where
// starting a process is slow; beside a full `pnpm check` it outlasts the 5s default.
const SPAWNS_GIT = { timeout: 20_000 };

test("the same files give the same tree", SPAWNS_GIT, () => {
  expect(workingTree(repo)).toBe(workingTree(repo));
});

test.each([
  ["an unstaged edit", "tracked.ts", "export const a = 2;\n"],
  ["an untracked file", "new.ts", "export const b = 1;\n"],
])("%s gives a new tree", SPAWNS_GIT, (_, file, content) => {
  const before = workingTree(repo);
  writeFileSync(join(repo, file), content);
  expect(workingTree(repo)).not.toBe(before);
});

// A racily clean entry: an edit that keeps the size and lands in the same second as the index
// write, so the file's stats still match the entry. Git re-hashes it because its mtime is not
// older than the index. Whole seconds, because Node cannot set an mtime to the nanosecond.
test("a same-size edit as old as the index gives a new tree", SPAWNS_GIT, () => {
  // Node cannot reset a ctime after writeFileSync, so git would spot the edit by ctime instead.
  git("config", "core.trustctime", "false");
  const file = join(repo, "tracked.ts");
  const index = join(repo, ".git", "index");
  // A second before the index write, so --refresh records the file's stats as clean, not racy.
  const indexSecond = Math.floor(statSync(index).mtimeMs / 1000) - 1;
  utimesSync(file, indexSecond, indexSecond);
  git("update-index", "--refresh");
  utimesSync(index, indexSecond, indexSecond);
  const before = workingTree(repo);
  writeFileSync(file, "export const a = 2;\n");
  utimesSync(file, indexSecond, indexSecond);
  expect(workingTree(repo)).not.toBe(before);
});

test("an ignored file leaves the tree as it was", SPAWNS_GIT, () => {
  const before = workingTree(repo);
  writeFileSync(join(repo, "ignored.txt"), "local\n");
  expect(workingTree(repo)).toBe(before);
});

test("taking the tree leaves what is staged as it was", SPAWNS_GIT, () => {
  writeFileSync(join(repo, "new.ts"), "export const b = 1;\n");
  workingTree(repo);
  expect(git("diff", "--cached", "--name-only").stdout).toBe("");
});

test("a pass covers the same tree for the gates it ran or fewer", () => {
  const pass = { tree: "t1", gates: ["format:check", "refs", "test"] };
  expect(covers(pass, "t1", ["format:check", "refs"])).toBe(true);
  expect(covers(pass, "t1", ["format:check", "refs", "e2e"])).toBe(false);
  expect(covers(pass, "t2", ["format:check"])).toBe(false);
  expect(covers(undefined, "t1", ["format:check"])).toBe(false);
});

test("a recorded pass reads back, and a torn record reads as none", () => {
  writePass({ tree: "t1", gates: ["refs"] }, repo);
  expect(readPass(repo)).toEqual({ tree: "t1", gates: ["refs"] });
  writeFileSync(join(repo, ".git", "wellkin-check-pass.json"), '{"tree":');
  expect(readPass(repo)).toBeUndefined();
});

test("a partial run's pass covers only the gates it ran", () => {
  const pass = passAfter(undefined, "t1", ["format:check", "lint"]);
  expect(covers(pass, "t1", ["format:check", "lint"])).toBe(true);
  expect(covers(pass, "t1", ["format:check", "lint", "e2e"])).toBe(false);
});

test("partial runs on the same files add up; on new files the record starts again", () => {
  const skipped = passAfter(undefined, "t1", ["lint", "test"]);
  const both = passAfter(skipped, "t1", ["e2e"]);
  expect(covers(both, "t1", ["lint", "test", "e2e"])).toBe(true);
  expect(covers(passAfter(both, "t2", ["e2e"]), "t2", ["lint"])).toBe(false);
});
