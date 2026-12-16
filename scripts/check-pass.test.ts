import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, test } from "vitest";
import { covers, readPass, workingTree, writePass } from "./check-pass.ts";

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

test("the same files give the same tree", () => {
  expect(workingTree(repo)).toBe(workingTree(repo));
});

test.each([
  ["an unstaged edit", "tracked.ts", "export const a = 2;\n"],
  ["an untracked file", "new.ts", "export const b = 1;\n"],
])("%s gives a new tree", (_, file, content) => {
  const before = workingTree(repo);
  writeFileSync(join(repo, file), content);
  expect(workingTree(repo)).not.toBe(before);
});

test("an ignored file leaves the tree as it was", () => {
  const before = workingTree(repo);
  writeFileSync(join(repo, "ignored.txt"), "local\n");
  expect(workingTree(repo)).toBe(before);
});

test("taking the tree leaves what is staged as it was", () => {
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
