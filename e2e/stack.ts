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

/** `E2E_SHARD=<current>/<total>` (Playwright's `--shard`), as CI's e2e jobs set; unset runs all. */
function shard(value: string | undefined): { current: number; total: number } | null {
  if (value === undefined || value === "") return null;
  const match = /^(\d+)\/(\d+)$/.exec(value);
  const current = Number(match?.[1]);
  const total = Number(match?.[2]);
  if (!match || current < 1 || current > total) {
    throw new Error(`E2E_SHARD must be <current>/<total>, as 1/2, not ${value}`);
  }
  return { current, total };
}

/** Which part of the journeys this run takes, when CI splits them across jobs. */
export const E2E_SHARD = shard(process.env.E2E_SHARD);

export interface WorkerPorts {
  apiPort: number;
  webPort: number;
}

/**
 * The ports of the worker with Playwright parallel index `index`. A checkout keeps ports for
 * {@link MAX_WORKERS} workers; one past them is another checkout's, so it throws, as `--workers`
 * on the command line can ask for more than E2E_WORKERS allows.
 */
export function e2eWorkerPorts(index: number): WorkerPorts {
  if (index >= MAX_WORKERS) {
    throw new Error(
      `Worker ${index + 1} has no ports of its own: a checkout keeps ports for ${MAX_WORKERS} workers. Run with --workers ${MAX_WORKERS} or fewer.`,
    );
  }
  return { apiPort: baseApiPort + index, webPort: baseWebPort + index };
}

/** What every worker's stack starts on, started once per run by the global setup. */
export interface SharedParts {
  /** Connection URL from which databases are copied from the seeded template. */
  adminUrl: string;
  /** The web build's directory. */
  webDir: string;
}

// Workers start after the global setup and inherit its environment, so it carries the parts.
const SHARED_ENV = {
  adminUrl: "WELLKIN_E2E_ADMIN_URL",
  webDir: "WELLKIN_E2E_WEB_DIR",
} as const satisfies Record<keyof SharedParts, string>;

/** Hands `parts` to the workers the global setup starts. */
export function handOverSharedParts(parts: SharedParts): void {
  process.env[SHARED_ENV.adminUrl] = parts.adminUrl;
  process.env[SHARED_ENV.webDir] = parts.webDir;
}

function requiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is unset: run the journeys through playwright.config.ts`);
  return value;
}

/** The parts the global setup handed over; throws outside a Playwright run. */
export function handedOverSharedParts(): SharedParts {
  return { adminUrl: requiredEnv(SHARED_ENV.adminUrl), webDir: requiredEnv(SHARED_ENV.webDir) };
}

// Web 6100–6899 steps around Storybook's 6006; api 4000–4799 sits above the E2E range; Storybook
// 7100–7899 clears both, so `pnpm shoot --story` runs beside `pnpm storybook`.
export const SHOOT_API_PORT = 4000 + offset;
export const SHOOT_WEB_PORT = 6100 + offset;
export const SHOOT_STORYBOOK_PORT = 7100 + offset;
