// The commit and branch the dev server runs from, stamped on every Finding it files.
import type { SourceRevision } from "@wellkin/core/server";
import type { CommandRunner } from "./command-runner.ts";

const GIT_TIMEOUT_MS = 5_000;

export function gitRevision(run: CommandRunner): () => Promise<SourceRevision> {
  /** The command's trimmed output, or null when git can't answer: unknown, never a guess. */
  async function git(...args: string[]): Promise<string | null> {
    const result = await run({ executable: "git", args, timeoutMs: GIT_TIMEOUT_MS });
    if (result.status !== "exited" || result.exitCode !== 0) return null;
    return result.stdout.trim() || null;
  }
  return async () => {
    const [commitSha, branch] = await Promise.all([
      git("rev-parse", "HEAD"),
      git("branch", "--show-current"),
    ]);
    return { commitSha, branch };
  };
}
