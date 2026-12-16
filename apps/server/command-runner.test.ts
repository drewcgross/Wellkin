import { describe, expect, test } from "vitest";
import { spawnCommand } from "./command-runner.ts";

// Node itself stands in for gh and git: always installed, and it never reaches the network.
const node = (script: string) => ({ executable: process.execPath, args: ["-e", script] });
const HANG = "setTimeout(() => {}, 60_000)";

describe("spawnCommand", () => {
  test("answers with the exit code and output", async () => {
    const result = await spawnCommand({
      ...node("process.stdin.pipe(process.stdout); console.error('warned')"),
      stdin: "hello",
      timeoutMs: 10_000,
    });

    expect(result).toEqual({ status: "exited", exitCode: 0, stdout: "hello", stderr: "warned\n" });
  });

  test("answers missing when the executable isn't installed", async () => {
    const result = await spawnCommand({
      executable: "wellkin-no-such-command",
      args: [],
      timeoutMs: 10_000,
    });

    expect(result).toEqual({ status: "missing" });
  });

  test("stops the command once its time is up", async () => {
    const result = await spawnCommand({ ...node(HANG), timeoutMs: 200 });

    expect(result).toEqual({ status: "timed-out" });
  });

  test("stops the command when the caller gives up", async () => {
    const controller = new AbortController();
    const running = spawnCommand({ ...node(HANG), timeoutMs: 10_000, signal: controller.signal });
    controller.abort();

    expect(await running).toEqual({ status: "cancelled" });
  });
});
