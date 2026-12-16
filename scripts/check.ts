// `pnpm check`: every gate a change must pass, in order, stopping at the first failure and
// naming it, so a failed run says which gate to re-run. The last line is always
// `pnpm check exit <code>`, pass or fail, so a log can be read for one fixed line.
// A prose-only change runs the light gates (scripts/check-scope.ts); `--full` runs every gate.
// Usage: node scripts/check.ts [--full]
import { spawnSync } from "node:child_process";
import { ALL_GATES, changedFiles, gatesFor } from "./check-scope.ts";

function seconds(since: number): string {
  return `${((performance.now() - since) / 1000).toFixed(1)}s`;
}

function main(): number {
  const changed = process.argv.includes("--full") ? undefined : changedFiles();
  const gates = changed === undefined ? ALL_GATES : gatesFor(changed);
  if (gates !== ALL_GATES) {
    process.stdout.write(
      `Prose-only change: running ${gates.join(", ")}. --full runs every gate.\n`,
    );
  }
  const passed: string[] = [];
  for (const gate of gates) {
    process.stdout.write(`\n▶ pnpm ${gate}\n`);
    const started = performance.now();
    // pnpm is a .cmd shim on Windows, which only a shell can launch.
    const { status } = spawnSync("pnpm", ["run", gate], {
      stdio: "inherit",
      shell: process.platform === "win32",
    });
    if (status !== 0) {
      process.stderr.write(
        `\n✖ pnpm check failed at \`pnpm ${gate}\` (exit ${status ?? "signal"}, ${seconds(started)}). Passed: ${passed.join(", ") || "none"}. Fix it, then re-run \`pnpm ${gate}\` before the full check.\n`,
      );
      return 1;
    }
    passed.push(gate);
    process.stdout.write(`✔ pnpm ${gate} (${seconds(started)})\n`);
  }
  process.stdout.write(`\n✔ pnpm check: all ${gates.length} gates passed\n`);
  return 0;
}

const code = main();
process.stdout.write(`pnpm check exit ${code}\n`);
process.exitCode = code;
