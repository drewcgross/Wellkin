import { expect, test } from "vitest";
import { skipsHooks } from "./refuse-skipped-hooks.ts";

test.each([
  ["--no-verify on commit", 'git commit -qm "WIP" --no-verify'],
  ["--no-verify on amend", "git commit --amend -q --no-verify -F msg.txt"],
  ["--no-verify on push", "git push --no-verify origin HEAD"],
  ["husky turned off", "HUSKY=0 git commit -m x"],
  ["hooks path emptied", "git -c core.hooksPath=/dev/null commit -m x"],
  ["later in a chain", 'cd "C:/repo" && git add -A && git commit --no-verify -m x'],
])("refuses %s", (_, command) => {
  expect(skipsHooks(command)).toBe(true);
});

test.each([
  ["a plain commit", 'git commit -m "Fix the --verify flag docs"'],
  ["a stash", "git stash push -u"],
  ["a word that only contains the flag", "echo no-verify-needed"],
  ["husky set to run", "HUSKY=1 git commit -m x"],
])("allows %s", (_, command) => {
  expect(skipsHooks(command)).toBe(false);
});
