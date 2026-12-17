// Where the E2E stack listens, and the instant its personas are seeded relative to. Fixed so
// journeys and screenshots are reproducible; the ports are clear of the dev defaults.
//
// Each checkout gets its own port pair, derived from its path, so worktrees can run `pnpm e2e`
// side by side. E2E_WEB_PORT / E2E_API_PORT override it. `pnpm shoot` takes its pair from a
// separate range, so it can run while `pnpm e2e` does.
const PORT_SPREAD = 800;

/** FNV-1a: stable across processes and runs, unlike a free-port probe. */
function checkoutOffset(path: string): number {
  let hash = 0x811c9dc5;
  for (const char of path.toLowerCase()) {
    hash = Math.imul(hash ^ (char.codePointAt(0) ?? 0), 0x01000193) >>> 0;
  }
  return hash % PORT_SPREAD;
}

const offset = checkoutOffset(import.meta.dirname);
const webPort = Number(process.env.E2E_WEB_PORT ?? 5200 + offset);
export const E2E_API_PORT = Number(process.env.E2E_API_PORT ?? 3200 + offset);
export const E2E_WEB_PORT = webPort;
export const E2E_WEB_URL = `http://localhost:${webPort}`;
export const E2E_ANCHOR = new Date("2026-03-01T09:30:00Z");

// Web 6100–6899 steps around Storybook's 6006; api 4000–4799 sits above the E2E range; Storybook
// 7100–7899 clears both, so `pnpm shoot --story` runs beside `pnpm storybook`.
export const SHOOT_API_PORT = 4000 + offset;
export const SHOOT_WEB_PORT = 6100 + offset;
export const SHOOT_STORYBOOK_PORT = 7100 + offset;
