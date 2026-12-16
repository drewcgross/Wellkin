// Runs a local command line tool (gh, git) for the dev-only Finding filer. Injected, so tests
// assert the commands issued without ever running them.
import { spawn } from "node:child_process";

export interface Command {
  executable: string;
  args: readonly string[];
  /** Written to the command's standard input, then closed. */
  stdin?: string | undefined;
  /** Killed once this passes; the result is then `timed-out`. */
  timeoutMs: number;
  /** Killed when this aborts, e.g. when the HTTP client gave up; the result is then `cancelled`. */
  signal?: AbortSignal | undefined;
}

export type CommandResult =
  | { status: "exited"; exitCode: number; stdout: string; stderr: string }
  /** The executable isn't installed or isn't on the PATH. */
  | { status: "missing" }
  | { status: "timed-out" }
  | { status: "cancelled" };

export type CommandRunner = (command: Command) => Promise<CommandResult>;

/** Runs commands as child processes of the server, in its working directory. */
export const spawnCommand: CommandRunner = (command) =>
  new Promise((resolve, reject) => {
    const timeout = AbortSignal.timeout(command.timeoutMs);
    // No shell: arguments reach the executable as given, so a title can't inject a command.
    const child = spawn(command.executable, command.args, {
      signal: command.signal ? AbortSignal.any([command.signal, timeout]) : timeout,
      windowsHide: true,
    });
    let stdout = "";
    let stderr = "";
    child.stdout.setEncoding("utf8").on("data", (chunk: string) => {
      stdout += chunk;
    });
    child.stderr.setEncoding("utf8").on("data", (chunk: string) => {
      stderr += chunk;
    });
    child.on("error", (error: NodeJS.ErrnoException) => {
      if (error.code === "ENOENT") resolve({ status: "missing" });
      else if (error.name === "AbortError") {
        resolve({ status: timeout.aborted ? "timed-out" : "cancelled" });
      } else reject(error);
    });
    child.on("close", (exitCode) => {
      // A null exit code means a signal ended it; the abort's "error" has already resolved.
      if (exitCode !== null) resolve({ status: "exited", exitCode, stdout, stderr });
    });
    child.stdin.end(command.stdin ?? "");
  });

/**
 * Why a command didn't succeed, in the tool's own words where it gave any; null when it exited 0.
 */
export function commandFailure(command: Command, result: CommandResult): string | null {
  const tool = command.executable;
  if (result.status === "missing") return `${tool} isn't installed`;
  if (result.status === "timed-out") {
    return `${tool} took longer than ${command.timeoutMs / 1000} seconds`;
  }
  if (result.status === "cancelled") return `${tool} was cancelled`;
  if (result.exitCode === 0) return null;
  return `${tool} said: ${result.stderr.trim() || `exit ${result.exitCode}`}`;
}
