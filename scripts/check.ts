// `pnpm check`: every gate a change must pass, stopping at the first failed stage and naming the
// gates that failed, so a failed run says which gate to re-run. The last line is always
// `pnpm check exit <code>`, pass or fail, so a log can be read for one fixed line.
// Locally `test` and `e2e` run side by side once the other gates pass; on CI (CI set) every gate
// runs one after another (scripts/check-plan.ts). Side-by-side gates' output is held until each
// finishes, so the two never interleave.
// A prose-only change runs the light gates (scripts/check-scope.ts); `--full` runs every gate.
// `--only <gates>` / `--skip <gates>` (comma-separated) narrow that set after the prose-only rule,
// so CI runs e2e in its own job and every other gate in another; a selection that leaves nothing
// to run passes at once.
// A run on files the last pass already covered stops at once (scripts/check-pass.ts); `--fresh`
// runs the gates anyway.
// Usage: node scripts/check.ts [--full] [--fresh] [--only <gates>] [--skip <gates>]
import { spawn } from "node:child_process";
import { covers, passAfter, readPass, workingTree, writePass } from "./check-pass.ts";
import { exitLine, failureMessage, type GateResult, planGates, type Stage } from "./check-plan.ts";
import {
  changedFiles,
  type Gate,
  gatesFor,
  isProseOnly,
  type Selection,
  selectionFrom,
} from "./check-scope.ts";

function seconds(since: number): string {
  return `${((performance.now() - since) / 1000).toFixed(1)}s`;
}

/** Runs one gate; `held` buffers its output and prints it, under its header, when it finishes. */
function runGate(gate: Gate, held: boolean): Promise<GateResult> {
  const started = performance.now();
  if (!held) process.stdout.write(`\n▶ pnpm ${gate}\n`);
  // pnpm is a .cmd shim on Windows, which only a shell can launch.
  const child = spawn("pnpm", ["run", gate], {
    stdio: held ? ["ignore", "pipe", "pipe"] : "inherit",
    shell: process.platform === "win32",
    // Piped output would otherwise lose its colours.
    env: held ? { ...process.env, FORCE_COLOR: process.env.FORCE_COLOR ?? "1" } : process.env,
  });
  const output: Buffer[] = [];
  child.stdout?.on("data", (chunk: Buffer) => output.push(chunk));
  child.stderr?.on("data", (chunk: Buffer) => output.push(chunk));
  return new Promise((resolve) => {
    child.on("error", (error) =>
      resolve({ gate, status: null, startError: error.message, seconds: seconds(started) }),
    );
    child.on("close", (status) => {
      if (held) {
        process.stdout.write(`\n▶ pnpm ${gate}\n`);
        process.stdout.write(Buffer.concat(output));
      }
      const result = { gate, status, seconds: seconds(started) };
      if (status === 0) process.stdout.write(`✔ pnpm ${gate} (${result.seconds})\n`);
      resolve(result);
    });
  });
}

function runStage(stage: Stage): Promise<GateResult[]> {
  const held = stage.length > 1;
  if (held)
    process.stdout.write(`\n▶ ${stage.map((gate) => `pnpm ${gate}`).join(" and ")} side by side\n`);
  return Promise.all(stage.map((gate) => runGate(gate, held)));
}

async function main(): Promise<number> {
  let selection: Selection;
  try {
    selection = selectionFrom(process.argv);
  } catch (error) {
    process.stderr.write(
      `✖ pnpm check: ${error instanceof Error ? error.message : String(error)}\n`,
    );
    return 2;
  }
  const changed = process.argv.includes("--full") ? undefined : changedFiles();
  const gates = gatesFor(changed, selection);
  if (isProseOnly(changed)) {
    process.stdout.write(
      `Prose-only change: running ${gates.join(", ") || "no gates"}. --full runs every gate.\n`,
    );
  }
  if (gates.length === 0) {
    process.stdout.write(`\n✔ pnpm check: no gates selected for this change\n`);
    return 0;
  }
  // Taken before the gates run, so an edit made during the run is not recorded as passed.
  const tree = workingTree();
  const previous = tree ? readPass() : undefined;
  if (tree && !process.argv.includes("--fresh") && covers(previous, tree, gates)) {
    process.stdout.write(
      `\n✔ pnpm check: these files already passed ${gates.length} gates. --fresh runs them again.\n`,
    );
    return 0;
  }
  const passed: Gate[] = [];
  for (const stage of planGates(gates, { ci: Boolean(process.env.CI) })) {
    const results = await runStage(stage);
    const failed = results.filter(({ status }) => status !== 0);
    if (failed.length > 0) {
      passed.push(...results.filter(({ status }) => status === 0).map(({ gate }) => gate));
      process.stderr.write(`\n${failureMessage(failed, passed)}\n`);
      return 1;
    }
    passed.push(...stage);
  }
  if (tree) writePass(passAfter(previous, tree, gates));
  process.stdout.write(`\n✔ pnpm check: all ${gates.length} gates passed\n`);
  return 0;
}

const code = await main();
process.stdout.write(`${exitLine(code)}\n`);
process.exitCode = code;
