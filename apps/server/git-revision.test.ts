import { describe, expect, test } from "vitest";
import type { Command, CommandResult, CommandRunner } from "./command-runner.ts";
import { gitRevision } from "./git-revision.ts";

function fakeGit(answers: Record<string, CommandResult>) {
  const commands: Command[] = [];
  const run: CommandRunner = async (command) => {
    commands.push(command);
    return (
      answers[command.args.join(" ")] ?? { status: "exited", exitCode: 128, stdout: "", stderr: "" }
    );
  };
  return { run, commands };
}

const answered = (stdout: string): CommandResult => ({
  status: "exited",
  exitCode: 0,
  stdout,
  stderr: "",
});

describe("gitRevision", () => {
  test("reads the commit and branch the server runs from", async () => {
    const { run } = fakeGit({
      "rev-parse HEAD": answered("3f2c1a9e8b7d0a1b2c3d4e5f60718293a4b5c6d7\n"),
      "branch --show-current": answered("feat/report-tab\n"),
    });

    expect(await gitRevision(run)()).toEqual({
      commitSha: "3f2c1a9e8b7d0a1b2c3d4e5f60718293a4b5c6d7",
      branch: "feat/report-tab",
    });
  });

  test("has no branch on a detached HEAD", async () => {
    const { run } = fakeGit({
      "rev-parse HEAD": answered("3f2c1a9e8b7d0a1b2c3d4e5f60718293a4b5c6d7\n"),
      "branch --show-current": answered("\n"),
    });

    expect(await gitRevision(run)()).toEqual({
      commitSha: "3f2c1a9e8b7d0a1b2c3d4e5f60718293a4b5c6d7",
      branch: null,
    });
  });

  test("knows neither when git is missing or the server isn't in a checkout", async () => {
    const missing = fakeGit({});
    const notACheckout = fakeGit({
      "rev-parse HEAD": {
        status: "exited",
        exitCode: 128,
        stdout: "",
        stderr: "fatal: not a git repository",
      },
    });

    for (const { run } of [missing, notACheckout]) {
      expect(await gitRevision(run)()).toEqual({ commitSha: null, branch: null });
    }
  });
});
