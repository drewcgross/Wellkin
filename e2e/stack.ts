// Where the E2E stack listens, and the instant its personas are seeded relative to. Fixed so
// journeys and screenshots are reproducible; the ports are clear of the dev defaults.
//
// Each checkout gets its own base port pair, derived from its path, so worktrees can run
// `pnpm e2e` side by side; E2E_WEB_PORT / E2E_API_PORT override it. Worker N of a run listens on
// the base pair + N, so each checkout's offset is a multiple of the most workers a run may have.
// `pnpm shoot` takes its pair from a separate range, so it can run while `pnpm e2e` does.
const PORT_SPREAD = 800;
/** The most workers a run may have: the ports each checkout keeps for its workers. */
const MAX_WORKERS = 8;

/** FNV-1a: stable across processes and runs, unlike a free-port probe. */
function checkoutOffset(path: string): number {
  let hash = 0x811c9dc5;
  for (const char of path.toLowerCase()) {
    hash = Math.imul(hash ^ (char.codePointAt(0) ?? 0), 0x01000193) >>> 0;
  }
  return (hash % (PORT_SPREAD / MAX_WORKERS)) * MAX_WORKERS;
}

/** 4 locally, 2 on CI so a 4-vCPU runner isn't overloaded; E2E_WORKERS overrides either. */
function workerCount(value: string | undefined): number {
  const count = Number(value ?? (process.env.CI ? 2 : 4));
  if (!Number.isInteger(count) || count < 1 || count > MAX_WORKERS) {
    throw new Error(`E2E_WORKERS must be a whole number from 1 to ${MAX_WORKERS}, not ${value}`);
  }
  return count;
}

const offset = checkoutOffset(import.meta.dirname);
const baseApiPort = Number(process.env.E2E_API_PORT ?? 3200 + offset);
const baseWebPort = Number(process.env.E2E_WEB_PORT ?? 5200 + offset);
export const E2E_ANCHOR = new Date("2026-03-01T09:30:00Z");

/** How many workers run the journeys at once, each on its own stack. */
export const E2E_WORKERS = workerCount(process.env.E2E_WORKERS);

/** The ports of the worker with Playwright parallel index `index`. */
export function e2eWorkerPorts(index: number): { apiPort: number; webPort: number } {
  return { apiPort: baseApiPort + index, webPort: baseWebPort + index };
}

/** The env vars through which the global setup hands the shared stack parts to the workers. */
export const E2E_SHARED_ENV = {
  adminUrl: "WELLKIN_E2E_ADMIN_URL",
  webDir: "WELLKIN_E2E_WEB_DIR",
} as const;

// Web 6100–6899 steps around Storybook's 6006; api 4000–4799 sits above the E2E range; Storybook
// 7100–7899 clears both, so `pnpm shoot --story` runs beside `pnpm storybook`.
export const SHOOT_API_PORT = 4000 + offset;
export const SHOOT_WEB_PORT = 6100 + offset;
export const SHOOT_STORYBOOK_PORT = 7100 + offset;
