// Whether node_modules was installed from the current pnpm-lock.yaml. A fresh worktree, or a
// pull that moved the lockfile, otherwise fails some gate minutes in on a missing package.
// pnpm copies the lockfile's last document (the project's packages; any before it are pnpm's
// own) to node_modules/.pnpm/lock.yaml, so the two match exactly after an install. A local
// file read and compare: milliseconds, no network.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const SEPARATOR = "\n---\n";

const FIX = "Run `pnpm install`, then `pnpm check --fresh`.";

/** Why the install does not match the lockfile and how to fix it, or undefined when it does. */
export function installDrift(lockfile: string, installed: string | undefined): string | undefined {
  if (installed === undefined) return `node_modules is not installed. ${FIX}`;
  // A checkout may have Windows line endings; pnpm writes \n.
  const lock = lockfile.replaceAll("\r\n", "\n");
  const last = lock.lastIndexOf(SEPARATOR);
  const packages = last === -1 ? lock : lock.slice(last + SEPARATOR.length);
  return packages === installed.replaceAll("\r\n", "\n")
    ? undefined
    : `node_modules was installed from a different pnpm-lock.yaml. ${FIX}`;
}

export function readInstallDrift(cwd = process.cwd()): string | undefined {
  const lockfile = join(cwd, "pnpm-lock.yaml");
  // No lockfile is a broken checkout the gates report better than this can.
  if (!existsSync(lockfile)) return undefined;
  const installed = join(cwd, "node_modules", ".pnpm", "lock.yaml");
  return installDrift(
    readFileSync(lockfile, "utf8"),
    existsSync(installed) ? readFileSync(installed, "utf8") : undefined,
  );
}
