// Where the E2E stack listens, and the instant its personas are seeded relative to. Fixed so
// journeys and screenshots are reproducible; the ports are clear of the dev defaults.
//
// Each checkout gets its own port pair, derived from its path, so worktrees can run `pnpm e2e`
// side by side. E2E_WEB_PORT / E2E_API_PORT override it.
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
