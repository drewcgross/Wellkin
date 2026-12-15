// Starts the real stack once per run, seeded at the fixed E2E anchor.
import { startStack } from "./start-stack.ts";
import { E2E_ANCHOR, E2E_API_PORT, E2E_WEB_PORT } from "./stack.ts";

export default function globalSetup(): Promise<() => Promise<void>> {
  return startStack({ apiPort: E2E_API_PORT, webPort: E2E_WEB_PORT, anchor: E2E_ANCHOR });
}
