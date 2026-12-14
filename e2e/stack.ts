// Where the E2E stack listens, and the instant its personas are seeded relative to. Fixed so
// journeys and screenshots are reproducible; the ports are clear of the dev defaults.
const webPort = Number(process.env.E2E_WEB_PORT ?? 5199);
export const E2E_API_PORT = Number(process.env.E2E_API_PORT ?? 3199);
export const E2E_WEB_PORT = webPort;
export const E2E_WEB_URL = `http://localhost:${webPort}`;
export const E2E_ANCHOR = new Date("2026-03-01T09:30:00Z");
