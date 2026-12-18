// Starts the parts every worker shares once per run: Postgres with the template seeded at the
// fixed E2E anchor, and the web build. Each worker's own stack starts on them (fixtures.ts).
import { startSharedParts } from "./start-stack.ts";
import { E2E_ANCHOR, E2E_SHARED_ENV } from "./stack.ts";

export default async function globalSetup(): Promise<() => Promise<void>> {
  const { adminUrl, webDir, stop } = await startSharedParts(E2E_ANCHOR);
  // Workers start after the global setup and inherit its environment.
  process.env[E2E_SHARED_ENV.adminUrl] = adminUrl;
  process.env[E2E_SHARED_ENV.webDir] = webDir;
  return stop;
}
