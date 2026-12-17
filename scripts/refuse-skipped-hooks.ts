// Claude Code PreToolUse hook (wired in .claude/settings.json): refuses a shell command that
// skips git hooks. The pre-commit hook runs the same gates as `pnpm check`, and agents skipped it
// to park work in progress and to reword a commit; both have a way that keeps the hooks.
import { readFileSync } from "node:fs";

const SKIPS_HOOKS = [/(^|\s)--no-verify(\s|$)/, /(^|\s)HUSKY=0(\s|$)/, /core\.hooksPath=/];

export const skipsHooks = (command: string) => SKIPS_HOOKS.some((pattern) => pattern.test(command));

const REFUSAL =
  "Git hooks run on every commit and push. To park work in progress, use `git stash`; " +
  "to reword a commit, amend it with the hooks running. If a hook fails, fix what it reports.";

if (import.meta.main) {
  const input: unknown = JSON.parse(readFileSync(0, "utf8"));
  const command =
    typeof input === "object" &&
    input !== null &&
    "tool_input" in input &&
    typeof input.tool_input === "object" &&
    input.tool_input !== null &&
    "command" in input.tool_input &&
    typeof input.tool_input.command === "string"
      ? input.tool_input.command
      : "";
  if (skipsHooks(command)) {
    process.stderr.write(`${REFUSAL}\n`);
    process.exit(2);
  }
}
