// Runs a local command line tool (gh, git) for the dev-only Finding filer. Injected, so tests
// assert the commands issued without ever running them.
import { spawn } from "node:child_process";

export interface Command {
  executable: string;
  args: readonly string[];
  /** Written to the command's standard input, then closed. */
  stdin?: string;
  /** Killed once this passes; the result is then `timed-out`. */
  timeoutMs: number;
}

export type CommandResult =
  | { status: "exited"; exitCode: number; stdout: string; stderr: string }
  /** The executable isn't installed or isn't on the PATH. */
  | { status: "missing" }
  | { status: "timed-out" };

export type CommandRunner = (command: Command) => Promise<CommandResult>;

/** Runs commands as child processes of the server, in its working directory. */
export const spawnCommand: CommandRunner = (command) =>
  new Promise((resolve, reject) => {
    // No shell: arguments reach the executable as given, so a title can't inject a command.
    const child = spawn(command.executable, command.args, {
      signal: AbortSignal.timeout(command.timeoutMs),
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
      else if (error.name === "AbortError") resolve({ status: "timed-out" });
      else reject(error);
    });
    child.on("close", (exitCode) => {
      // A null exit code means a signal ended it; the abort's "error" has already resolved.
      if (exitCode !== null) resolve({ status: "exited", exitCode, stdout, stderr });
    });
    child.stdin.end(command.stdin ?? "");
  });
