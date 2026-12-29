// `pnpm boards <feature>`: every approved board has a story that shows it, so a fidelity review
// can shoot each board before it starts (#295). A board is a PNG in
// docs/reference/<feature>/approved/; a story claims one with `parameters: { board: "<file name
// without .png>" }`, or an array of them. Lists the boards no story claims and exits 1 if any.
// Usage: node scripts/board-coverage.ts <feature>
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

/** The board names a story source claims, through `board: "x"` or `board: ["x", "y"]`. */
export function boardsInSource(source: string): string[] {
  const boards: string[] = [];
  for (const [, single, list] of source.matchAll(/\bboard:\s*(?:"([^"]+)"|\[([^\]]*)\])/g)) {
    if (single !== undefined) boards.push(single);
    if (list !== undefined) {
      for (const [, name] of list.matchAll(/"([^"]+)"/g)) if (name !== undefined) boards.push(name);
    }
  }
  return boards;
}

/** The boards, in order, that no story source claims. */
export function uncoveredBoards(boards: readonly string[], sources: readonly string[]): string[] {
  const claimed = new Set(sources.flatMap(boardsInSource));
  return boards.filter((board) => !claimed.has(board));
}

function main(feature: string | undefined): number {
  if (!feature) {
    process.stderr.write("usage: pnpm boards <feature>   (a folder in docs/reference/)\n");
    return 2;
  }
  const folder = join("docs/reference", feature, "approved");
  if (!existsSync(folder)) {
    process.stderr.write(`${folder} doesn't exist: no approved boards to cover\n`);
    return 2;
  }
  const boards = readdirSync(folder)
    .filter((file) => file.endsWith(".png"))
    .map((file) => file.slice(0, -".png".length))
    .toSorted();
  const storyFiles = execFileSync(
    "git",
    ["ls-files", "--cached", "--others", "--exclude-standard", "*.stories.tsx"],
    {
      encoding: "utf8",
    },
  )
    .split("\n")
    .filter(Boolean);
  const missing = uncoveredBoards(
    boards,
    storyFiles.map((file) => readFileSync(file, "utf8")),
  );
  if (missing.length === 0) {
    process.stdout.write(`${boards.length} boards, each claimed by a story\n`);
    return 0;
  }
  process.stderr.write(`${missing.length} of ${boards.length} boards have no story:\n`);
  for (const board of missing) process.stderr.write(`  ${board}\n`);
  return 1;
}

if (import.meta.main) process.exit(main(process.argv[2]));
