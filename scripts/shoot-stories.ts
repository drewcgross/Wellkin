// `pnpm shoot --story`: serves Storybook and opens a story at the state its play function ends
// on. See shoot.ts for why a dev server, not a static build or the Vitest browser.
import { type ChildProcess, spawn } from "node:child_process";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { Page } from "@playwright/test";

const repoRoot = fileURLToPath(new URL("../", import.meta.url));
// A cold start pre-bundles Storybook's and the stories' dependencies before index.json answers.
const START_TIMEOUT_MS = 60_000;
// The first story compiles every module it imports; later ones reuse them. Plays in this repo
// finish in a few seconds.
const STORY_TIMEOUT_MS = 60_000;

/** The story ids in Storybook's `index.json`, leaving out docs entries. */
function storyIdsOf(index: unknown): Set<string> {
  const entries =
    typeof index === "object" && index !== null && "entries" in index ? index.entries : null;
  if (typeof entries !== "object" || entries === null) throw new Error("index.json has no entries");
  return new Set(
    Object.entries(entries)
      .filter(
        ([, entry]) =>
          typeof entry === "object" && entry !== null && "type" in entry && entry.type === "story",
      )
      .map(([id]) => id),
  );
}

async function waitForIndex(url: string, storybook: ChildProcess): Promise<Set<string>> {
  const deadline = performance.now() + START_TIMEOUT_MS;
  while (performance.now() < deadline) {
    if (storybook.exitCode !== null) throw new Error(`Storybook exited with ${storybook.exitCode}`);
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(2_000) });
      if (response.ok) {
        return storyIdsOf(await response.json());
      }
    } catch {
      // Not listening yet.
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error(`Storybook did not answer ${url} within ${START_TIMEOUT_MS / 1000}s`);
}

export interface Storybook {
  url: string;
  stop: () => void;
}

/**
 * Starts Storybook's dev server (preview only, no manager UI) on `port` and resolves once it lists
 * its stories. Throws, after stopping it, when any of `stories` is not one of them.
 */
export async function startStorybook(port: number, stories: readonly string[]): Promise<Storybook> {
  const require = createRequire(import.meta.url);
  const bin = join(dirname(require.resolve("storybook/package.json")), "dist/bin/dispatcher.js");
  const storybook = spawn(
    process.execPath,
    [bin, "dev", "--ci", "--preview-only", "--exact-port", "--port", String(port), "--quiet"],
    { cwd: repoRoot, stdio: ["ignore", "ignore", "inherit"] },
  );
  const url = `http://localhost:${port}`;
  const stop = () => storybook.kill();
  try {
    const known = await waitForIndex(`${url}/index.json`, storybook);
    const unknown = stories.filter((id) => !known.has(id));
    if (unknown.length > 0) {
      throw new Error(`No story ${unknown.join(", ")}; see ${url}/index.json for every story id`);
    }
  } catch (error) {
    stop();
    throw error;
  }
  return { url, stop };
}

/**
 * Opens story `id` in `page` and resolves once its play function has finished, leaving the
 * screen as the play left it. Throws with Storybook's message when the story or its play fails.
 */
export async function openStory(page: Page, storybookUrl: string, id: string): Promise<void> {
  await page.goto(`${storybookUrl}/iframe.html?id=${id}&viewMode=story`);
  // The preview's current render reaches "finished" after play, whether it passed or failed.
  // Written as source: the preview global is Storybook's, untyped here.
  await page.waitForFunction(
    `globalThis.__STORYBOOK_PREVIEW__?.currentRender?.id === ${JSON.stringify(id)} &&
      globalThis.__STORYBOOK_PREVIEW__.currentRender.phase === "finished"`,
    undefined,
    { timeout: STORY_TIMEOUT_MS },
  );
  const failure = await page.evaluate(() =>
    document.body.classList.contains("sb-show-errordisplay")
      ? (document.getElementById("error-message")?.textContent ?? "unknown error")
      : null,
  );
  if (failure !== null) throw new Error(`Story ${id} failed: ${failure}`);
}
