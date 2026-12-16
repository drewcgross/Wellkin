// Removes agent worktrees (under .claude/worktrees/) whose branch is merged into the current
// branch, and deletes those branches with `git branch -d`, which refuses unmerged work. An
// unmerged worktree is listed and kept. Other worktrees (sibling checkouts) are never touched.
// Usage: node scripts/prune-worktrees.ts [--dry-run]
import { spawnSync } from "node:child_process";

// Agent worktree paths are deep enough to pass Windows' 260-character limit.
const git = (...args: string[]) =>
  spawnSync("git", ["-c", "core.longpaths=true", ...args], { encoding: "utf8" });

interface Worktree {
  path: string;
  branch: string | undefined;
}

function agentWorktrees(): Worktree[] {
  const blocks = git("worktree", "list", "--porcelain").stdout.trim().split(/\n\n+/);
  return blocks
    .map((block) => ({
      path: /^worktree (.+)$/m.exec(block)?.[1] ?? "",
      branch: /^branch refs\/heads\/(.+)$/m.exec(block)?.[1],
    }))
    .filter(({ path }) => /[\\/]\.claude[\\/]worktrees[\\/]/.test(path));
}

const isMerged = (branch: string) =>
  git("merge-base", "--is-ancestor", branch, "HEAD").status === 0;

function main(): number {
  const dryRun = process.argv.includes("--dry-run");
  let failed = 0;
  for (const { path, branch } of agentWorktrees()) {
    if (branch !== undefined && !isMerged(branch)) {
      process.stdout.write(`kept     ${path} [${branch}]: not merged into HEAD\n`);
      continue;
    }
    process.stdout.write(
      `${dryRun ? "would remove" : "removed "} ${path} [${branch ?? "detached"}]\n`,
    );
    if (dryRun) continue;
    const removed = git("worktree", "remove", "--force", path);
    const deleted = branch === undefined ? removed : git("branch", "-d", branch);
    if (removed.status !== 0 || deleted.status !== 0) {
      process.stderr.write(removed.stderr + (deleted === removed ? "" : deleted.stderr));
      failed += 1;
    }
  }
  if (!dryRun) git("worktree", "prune");
  return failed === 0 ? 0 : 1;
}

process.exitCode = main();
