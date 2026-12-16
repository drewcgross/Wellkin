// `pnpm shoot <route>… [--persona <key>] [--width <px>]… [--anchor <ISO instant>] [--out <dir>]`:
// screenshots app routes as a persona, for comparing a UI change against its design.
// Starts its own stack (as `pnpm e2e` does, on a separate port pair) and stops it after, so it
// never touches the dev database or a dev server. Needs Docker. Prints one PNG path per line.
//
// Defaults: persona long-history (Lena Long, the fullest data), widths 1440 and 390, anchor now,
// out test-results/shots. A route keeps its query, so `biometrics?record=` shoots the open
// recording sheet. The leading slash is optional: Git Bash rewrites `/biometrics` into a
// Windows path, so write routes without it there.
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { chromium, type Page } from "@playwright/test";
import { DEV_USER_STORAGE_KEY } from "@wellkin/core";
import { systemClock } from "@wellkin/core/server";
import { PersonaKey, personaUserId, personas } from "@wellkin/dev-seed";
import { SHOOT_API_PORT, SHOOT_WEB_PORT } from "../e2e/stack.ts";
import { startStack } from "../e2e/start-stack.ts";

const FIRST_VIEWPORT_HEIGHT = 1000;
const MAX_HEIGHT = 8000;

function isPersonaKey(value: string): value is PersonaKey {
  return personas.some((persona) => persona.key === value);
}

function normaliseRoute(route: string): string {
  if (/^[a-z]:[\\/]/i.test(route)) {
    throw new Error(
      `Route "${route}" is a file path: drop the leading slash (biometrics, not /biometrics)`,
    );
  }
  return route.startsWith("/") ? route : `/${route}`;
}

/** `/biometrics/measurements?record=` → `biometrics-measurements-record`. */
function slug(route: string): string {
  return route.replaceAll(/[^a-z0-9]+/gi, "-").replaceAll(/^-|-$/g, "") || "root";
}

// The app scrolls inside a fixed-height frame, so Playwright's fullPage capture stops at the
// window. Growing the viewport by the deepest scroller's hidden height shows all of it. With a
// dialog open only its scrollers count, so a sheet keeps its own height over a long page.
async function fitToContent(page: Page, width: number): Promise<void> {
  const hidden = await page.evaluate(() => {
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
  const height = Math.min(FIRST_VIEWPORT_HEIGHT + hidden, MAX_HEIGHT);
  await page.setViewportSize({ width, height });
}

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    persona: { type: "string", default: PersonaKey.LongHistory },
    width: { type: "string", multiple: true, default: ["1440", "390"] },
    anchor: { type: "string" },
    out: { type: "string", default: join("test-results", "shots") },
  },
});

if (positionals.length === 0)
  throw new Error("Name at least one route, e.g. pnpm shoot biometrics");
const routes = positionals.map(normaliseRoute);
const persona = values.persona;
if (!isPersonaKey(persona)) {
  const keys = personas.map((each) => each.key).join(", ");
  throw new Error(`Unknown persona "${persona}"; expected one of: ${keys}`);
}
const anchor = values.anchor === undefined ? systemClock.now() : new Date(values.anchor);
if (Number.isNaN(anchor.getTime())) throw new Error(`Invalid --anchor "${values.anchor}"`);
const widths = values.width.map(Number);

mkdirSync(values.out, { recursive: true });
const stop = await startStack({ apiPort: SHOOT_API_PORT, webPort: SHOOT_WEB_PORT, anchor });
const browser = await chromium.launch();
try {
  const userId = personaUserId(persona);
  for (const width of widths) {
    const page = await browser.newPage({
      viewport: { width, height: FIRST_VIEWPORT_HEIGHT },
      reducedMotion: "reduce",
    });
    await page.addInitScript(([key, id]) => localStorage.setItem(key, id), [
      DEV_USER_STORAGE_KEY,
      userId,
    ] as const);
    for (const route of routes) {
      await page.setViewportSize({ width, height: FIRST_VIEWPORT_HEIGHT });
      await page.goto(`http://localhost:${SHOOT_WEB_PORT}${route}`, { waitUntil: "networkidle" });
      await fitToContent(page, width);
      const path = join(values.out, `${slug(route)}-${width}.png`);
      await page.screenshot({ path });
      process.stdout.write(`${path}\n`);
    }
    await page.close();
  }
} finally {
  await browser.close();
  await stop();
}
