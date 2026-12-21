// The E2E setup cache's keys: a hash of everything that can change what a cached artifact holds.
// The key is the only test of whether a cached artifact is valid, so a file is an input unless it
// surely isn't: a missed input would serve a stale build, an extra one only costs a rebuild.
import { createHash } from "node:crypto";

export interface SourceFile {
  /** Relative to the repository root, with forward slashes. */
  path: string;
  content: string | Uint8Array;
}

// The SPA bundles the web app with the packages and modules it imports; the root files decide
// which Node, dependency versions (and patches) Vite and the bundle get, and how TypeScript
// compiles.
const WEB_BUILD_DIRS = ["apps/web/", "packages/", "modules/", "patches/"];
const WEB_BUILD_ROOT_FILES = [
  ".nvmrc",
  "pnpm-lock.yaml",
  "pnpm-workspace.yaml",
  "package.json",
  "tsconfig.json",
];
// No bundle imports a test, a story or a doc.
const NEVER_BUILT = /(\.test\.tsx?|\.stories\.tsx?|\.md)$/;

/**
 * Gitignored files the build reads, as git pathspecs: Vite loads `.env`, `.env.local`,
 * `.env.[mode]` and `.env.[mode].local` from the app's directory, and every `.env*` is ignored.
 */
export const WEB_BUILD_IGNORED_INPUTS = ["apps/web/.env*"];

/** Whether a change to the file at `path` (as {@link SourceFile.path}) can change the web build. */
export function isWebBuildInput(path: string): boolean {
  if (NEVER_BUILT.test(path)) return false;
  return WEB_BUILD_ROOT_FILES.includes(path) || WEB_BUILD_DIRS.some((dir) => path.startsWith(dir));
}

/**
 * The web build's key: its input files' contents and the arguments it runs Vite with (its mode
 * among them). `files` may hold any files of the checkout; those that aren't inputs don't count.
 */
export function webBuildKey(files: readonly SourceFile[], viteArgs: readonly string[]): string {
  const hash = createHash("sha256");
  hash.update(JSON.stringify(viteArgs));
  const inputs = files.filter((file) => isWebBuildInput(file.path));
  for (const file of inputs.toSorted((a, b) => (a.path < b.path ? -1 : 1))) {
    hash.update(`\0${file.path}\0${createHash("sha256").update(file.content).digest("hex")}`);
  }
  return hash.digest("hex").slice(0, 32);
}
