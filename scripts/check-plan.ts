// How `pnpm check` runs its gates: a plan is a list of stages, run one after another; the gates
// in a stage run at the same time. Locally the two longest gates, `test` and `e2e`, share the
// last stage, so neither waits on the other. On CI every gate has its own stage: a 4-vCPU runner
// shared between them would slow both. CI also runs e2e in jobs of its own (`--only e2e`).
import type { Gate } from "./check-scope.ts";

export type Stage = readonly Gate[];

const SIDE_BY_SIDE: readonly Gate[] = ["test", "e2e"];

export function planGates(gates: readonly Gate[], { ci }: { ci: boolean }): Stage[] {
  if (ci) return gates.map((gate) => [gate]);
  const together = gates.filter((gate) => SIDE_BY_SIDE.includes(gate));
  const alone: Stage[] = gates.filter((gate) => !SIDE_BY_SIDE.includes(gate)).map((gate) => [gate]);
  return together.length > 0 ? [...alone, together] : alone;
}

export interface GateResult {
  gate: Gate;
  /** Exit code, or null when a signal ended the gate or it never started. */
  status: number | null;
  /** Why the gate's process could not be started, when it couldn't. */
  startError?: string;
  seconds: string;
}

function outcome({ status, startError }: GateResult): string {
  if (startError !== undefined) return `could not start: ${startError}`;
  return `exit ${status ?? "signal"}`;
}

/** Names every gate that failed (two can, when they ran side by side) and what to re-run. */
export function failureMessage(failed: readonly GateResult[], passed: readonly Gate[]): string {
  const at = failed
    .map((result) => `\`pnpm ${result.gate}\` (${outcome(result)}, ${result.seconds})`)
    .join(" and ");
  const rerun = failed.map(({ gate }) => `\`pnpm ${gate}\``).join(" and ");
  return `✖ pnpm check failed at ${at}. Passed: ${passed.join(", ") || "none"}. Fix ${failed.length > 1 ? "them" : "it"}, then re-run ${rerun} before the full check.`;
}

/** Always the last line, pass or fail, so a log can be read for one fixed line. */
export const exitLine = (code: number) => `pnpm check exit ${code}`;
