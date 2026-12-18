// The journeys' `test`: each Playwright worker gets its own stack, a database copied from the
// seeded template with its own API and web servers, so workers never see each other's writes.
// The global setup starts the parts every worker shares and hands them over through env vars.
import { test as base } from "@playwright/test";
import { startWorkerStack, type WorkerStack } from "./start-stack.ts";
import { E2E_SHARED_ENV, e2eWorkerPorts } from "./stack.ts";

// Copying the template and starting the API server can outlast the default 30s fixture timeout
// when several workers start at once.
const STACK_TIMEOUT_MS = 90_000;

function shared(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is unset: run the journeys through playwright.config.ts`);
  return value;
}

export const test = base.extend<object, { stack: WorkerStack }>({
  stack: [
    // oxlint-disable-next-line no-empty-pattern -- Playwright requires a fixture to destructure its first parameter, even with no dependencies
    async ({}, use, { parallelIndex, workerIndex }) => {
      // Ports follow the parallel index, so a worker restarted after a failure takes over its
      // predecessor's ports; the database follows the worker index, so it starts from the template.
      const stack = await startWorkerStack({
        adminUrl: shared(E2E_SHARED_ENV.adminUrl),
        webDir: shared(E2E_SHARED_ENV.webDir),
        databaseName: `wellkin_e2e_${workerIndex}`,
        ...e2eWorkerPorts(parallelIndex),
      });
      try {
        await use(stack);
      } finally {
        await stack.stop();
      }
    },
    { scope: "worker", timeout: STACK_TIMEOUT_MS },
  ],
  baseURL: async ({ stack }, use) => {
    await use(stack.webUrl);
  },
});

export { expect, type Locator, type Page } from "@playwright/test";
