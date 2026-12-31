// `pnpm shoot <route>… [--story <id>]… [--persona <key>] [--width <px>]… [--anchor <ISO instant>]
// [--out <dir>]`: screenshots app routes as a persona, and Storybook stories, for comparing a UI
// change against its design. Prints one PNG path per line.
//
// Routes: starts its own stack (as `pnpm e2e` does, on a separate port pair) and stops it after,
// so it never touches the dev database or a dev server. Needs Docker. A route keeps its query, so
// `biometrics?record=` shoots the open recording sheet. The leading slash is optional: Git Bash
// rewrites `/biometrics` into a Windows path, so write routes without it there.
//
// Stories: for what no route reaches (an open menu, a dialog part-way through, a failure). Each
// is shot once its play function has finished, so the screen is the state the play ends on. It
// starts Storybook's dev server, preview only, on this checkout's own port: no Docker, and only
// the stories asked for are compiled, where a static build compiles every one first. Vitest's
// storybook project would run plays in the same browser but reports results, not pages, so
// screenshotting through it needs a custom test per shot. A play that ends in a hover state marks
// the element with `hoverForShot` (.storybook/shoot-hover.ts): the real mouse moves onto it just
// before the shot, as a play's synthetic pointer events don't apply CSS `:hover`.
//
// Defaults: persona long-history (Lena Long, the fullest data), widths 1440 and 390, anchor now,
// out test-results/shots.
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { chromium, type Browser, type Page } from "@playwright/test";
import { DEV_USER_STORAGE_KEY } from "@wellkin/core";
import { systemClock } from "@wellkin/core/server";
import { personaUserId } from "@wellkin/dev-seed";
import { SHOOT_API_PORT, SHOOT_STORYBOOK_PORT, SHOOT_WEB_PORT } from "../e2e/stack.ts";
import { startStack } from "../e2e/start-stack.ts";
import { type ShootArgs, parseShootArgs } from "./shoot-args.ts";
import { openStory, startStorybook } from "./shoot-stories.ts";

const FIRST_VIEWPORT_HEIGHT = 1000;
const MAX_HEIGHT = 8000;

/** `/biometrics/measurements?record=` → `biometrics-measurements-record`. */
function slug(route: string): string {
  return route.replaceAll(/[^a-z0-9]+/gi, "-").replaceAll(/^-|-$/g, "") || "root";
}

// A sheet kept to part of the window shows only that part of each growth, so takes several.
const MAX_FIT_ROUNDS = 8;

// The app scrolls inside a fixed-height frame, so Playwright's fullPage capture stops at the
// window. Growing the viewport by the deepest scroller's hidden height shows all of it. With a
// dialog open only its scrollers count, so a sheet keeps its own height over a long page.
//
// A resize lands a frame or more later, and content can still arrive after it, so each round
// waits for the page to redraw at the new size and measures again; it stops once nothing is
// hidden. Without this a shot could be taken at the old height, cutting the page off.
async function fitToContent(page: Page, width: number): Promise<void> {
  let height = FIRST_VIEWPORT_HEIGHT;
  for (let round = 0; round < MAX_FIT_ROUNDS; round++) {
    await settle(page, height);
    const hidden = await hiddenHeight(page);
    if (hidden <= 0 || height >= MAX_HEIGHT) return;
    height = Math.min(height + hidden, MAX_HEIGHT);
    await page.setViewportSize({ width, height });
  }
  throw new Error(`Page height kept changing after ${MAX_FIT_ROUNDS} resizes`);
}

/** Waits until the window reports `height` and two frames have drawn at that size. */
async function settle(page: Page, height: number): Promise<void> {
  await page.waitForFunction((expected) => window.innerHeight === expected, height);
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise<void>((resolve) => {
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
    });
  });
}

/** How far the deepest scroller (or the document) runs past the window. */
async function hiddenHeight(page: Page): Promise<number> {
  return page.evaluate(() => {
    const dialog = document.querySelector("dialog[open], [role='dialog']");
    let most = 0;
    for (const element of (dialog ?? document).querySelectorAll("*")) {
      const overflow = getComputedStyle(element).overflowY;
      if (overflow === "auto" || overflow === "scroll") {
        most = Math.max(most, element.scrollHeight - element.clientHeight);
      }
    }
    if (dialog) return most;
    return Math.max(most, document.documentElement.scrollHeight - window.innerHeight);
  });
}

/**
 * Moves the real mouse onto the element a story's play marked with `hoverForShot`, so the shot
 * shows its CSS `:hover`. With none marked the mouse moves to the page's corner, so the previous
 * shot's hover doesn't carry into this one on the shared page.
 */
async function hoverMarked(page: Page): Promise<void> {
  // The mouse goes to a point on the element, not through locator.hover(), whose actionability
  // checks time out on SVG parts such as a figure's `<use>` regions. The box's centre comes first;
  // a shape with a hole there (a muscle's two halves) gets the first point of a grid that hits it.
  const point = await page.evaluate(() => {
    const el = document.querySelector("[data-shoot-hover]");
    if (!el) return null;
    const r = el.getBoundingClientRect();
    const on = (x: number, y: number) => {
      const hit = document.elementFromPoint(x, y);
      return hit !== null && (hit === el || el.contains(hit));
    };
    const centre = { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    if (on(centre.x, centre.y)) return centre;
    for (let i = 1; i < 10; i++)
      for (let j = 1; j < 10; j++) {
        const x = r.x + (r.width * i) / 10;
        const y = r.y + (r.height * j) / 10;
        if (on(x, y)) return { x, y };
      }
    return centre;
  });
  await page.mouse.move(point?.x ?? 0, point?.y ?? 0);
  // A hover colour may transition in: shoot once every running transition has finished.
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter((a) => a instanceof CSSTransition)
        .map((a) => a.finished),
    ),
  );
}

/** Opens each target at each width, fits the viewport to it and saves it as `<name>-<width>.png`. */
async function shootEach(
  browser: Browser,
  args: ShootArgs,
  targets: readonly string[],
  open: (page: Page, target: string) => Promise<void>,
  name: (target: string) => string,
  init?: (page: Page) => Promise<void>,
): Promise<void> {
  for (const width of args.widths) {
    const page = await browser.newPage({
      viewport: { width, height: FIRST_VIEWPORT_HEIGHT },
      reducedMotion: "reduce",
    });
    await init?.(page);
    for (const target of targets) {
      await page.setViewportSize({ width, height: FIRST_VIEWPORT_HEIGHT });
      await open(page, target);
      await fitToContent(page, width);
      await hoverMarked(page);
      const path = join(args.out, `${name(target)}-${width}.png`);
      await page.screenshot({ path });
      process.stdout.write(`${path}\n`);
    }
    await page.close();
  }
}

async function shootRoutes(browser: Browser, args: ShootArgs): Promise<void> {
  const anchor = args.anchor ?? systemClock.now();
  const stop = await startStack({ apiPort: SHOOT_API_PORT, webPort: SHOOT_WEB_PORT }, anchor);
  try {
    const userId = personaUserId(args.persona);
    await shootEach(
      browser,
      args,
      args.routes,
      async (page, route) => {
        await page.goto(`http://localhost:${SHOOT_WEB_PORT}${route}`, { waitUntil: "networkidle" });
      },
      slug,
      async (page) => {
        await page.addInitScript(([key, id]) => localStorage.setItem(key, id), [
          DEV_USER_STORAGE_KEY,
          userId,
        ] as const);
      },
    );
  } finally {
    await stop();
  }
}

async function shootStories(browser: Browser, args: ShootArgs): Promise<void> {
  const storybook = await startStorybook(SHOOT_STORYBOOK_PORT, args.stories);
  try {
    await shootEach(
      browser,
      args,
      args.stories,
      (page, id) => openStory(page, storybook.url, id),
      (id) => id,
    );
  } finally {
    storybook.stop();
  }
}

const args = parseShootArgs(process.argv.slice(2));
mkdirSync(args.out, { recursive: true });
const browser = await chromium.launch();
try {
  if (args.routes.length > 0) await shootRoutes(browser, args);
  if (args.stories.length > 0) await shootStories(browser, args);
} finally {
  await browser.close();
}
