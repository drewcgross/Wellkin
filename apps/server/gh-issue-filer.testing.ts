// Shared by the gh issue filer's tests: a Finding, a fake gh, and readers of what gh was given.
import { readFileSync } from "node:fs";
import { type Clock, type Finding, IssueFilerError } from "@wellkin/core/server";
import type { Command, CommandResult, CommandRunner } from "./command-runner.ts";

export const finding: Finding = {
  kind: "defect",
  title: "Weight chart overlaps the legend",
  note: "On a narrow window the legend sits on top of the last point.\n\nOnly in Chrome.",
  context: {
    url: "http://localhost:5173/biometrics/measurements/weight",
    persona: { id: "0b8f8a6e-1c1e-5a39-9d3e-1f6f2b0f0004", name: "Ike Imperial" },
    viewport: { width: 390, height: 844 },
    userAgent: "Mozilla/5.0 (X11; Linux x86_64) Chrome/140.0",
    capturedAt: "2026-12-16T09:30:00.000Z",
  },
  evidence: [],
  screenshots: [],
  revision: { commitSha: "3f2c1a9e8b7d", branch: "feat/report-tab" },
};

export const clock: Clock = { now: () => new Date("2026-12-16T09:30:00.000Z") };

// Two different 1×1 PNGs, so each file can be told apart from the other.
export const PNG_ONE =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
export const PNG_TWO =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=";

export const CREATED = {
  exitCode: 0,
  stdout: "https://github.com/drewcgross/Wellkin/issues/412\n",
  stderr: "",
};

/** Records each command and answers with the next result, or `CREATED` once they run out. */
export function fakeRunner(...results: CommandResult[]) {
  const commands: Command[] = [];
  const run: CommandRunner = async (command) => {
    commands.push(command);
    return results.shift() ?? { status: "exited", ...CREATED };
  };
  return { run, commands };
}

/** The `--attach` values gh was given, split into the file and its alt text. */
export function attachments(command: Command | undefined) {
  const args = command?.args ?? [];
  return args
    .filter((_arg, index) => args[index - 1] === "--attach")
    .map((value) => {
      const [file = "", alt] = value.split("#");
      return { file, alt };
    });
}

/** Records each command with the screenshot files as gh would read them, then answers. */
export function readingRunner(result: CommandResult | Error) {
  const seen: { command: Command; files: Buffer[]; body: string }[] = [];
  const run: CommandRunner = async (command) => {
    const files = attachments(command).map(({ file }) => readFileSync(file));
    const bodyFile = command.args[command.args.indexOf("--body-file") + 1] ?? "";
    seen.push({ command, files, body: readFileSync(bodyFile, "utf8") });
    if (result instanceof Error) throw result;
    return result;
  };
  return { run, seen };
}

export function exited(exitCode: number, stderr: string): CommandResult {
  return { status: "exited", exitCode, stdout: "", stderr };
}

export function listed(issues: { number: number; title: string; state: string }[]): CommandResult {
  return { status: "exited", exitCode: 0, stdout: JSON.stringify(issues), stderr: "" };
}

/** What `gh issue view --json parent,body` says of the filed issue. */
export function viewed(parent: number | null, body: string): CommandResult {
  return {
    status: "exited",
    exitCode: 0,
    stdout: JSON.stringify({ parent: parent === null ? null : { number: parent }, body }),
    stderr: "",
  };
}

/** Each command's first three arguments: enough to tell them apart. */
export function commandsOf(commands: Command[]) {
  return commands.map(({ args }) => args.slice(0, 3));
}

export async function filingError(promise: Promise<unknown>): Promise<IssueFilerError> {
  const error = await promise.then(
    () => undefined,
    (thrown: unknown) => thrown,
  );
  if (!(error instanceof IssueFilerError))
    throw new Error(`expected an IssueFilerError, got ${String(error)}`);
  return error;
}
