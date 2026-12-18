// Starts the parts every worker shares once per run: Postgres with the template seeded at the
// fixed E2E anchor, and the web build. Each worker's own stack starts on them (fixtures.ts).
import { startSharedParts } from "./start-stack.ts";
import { E2E_ANCHOR, handOverSharedParts } from "./stack.ts";

export default async function globalSetup(): Promise<() => Promise<void>> {
  const { parts, stop } = await startSharedParts(E2E_ANCHOR);
  handOverSharedParts(parts);
  return stop;
}
