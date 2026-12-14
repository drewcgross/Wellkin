// Public test kit of @wellkin/core: used by integration tests in every package.
export type { IdGenerator } from "./src/ids/ids.ts";
export { sequentialIds } from "./src/ids/ids.ts";
export type { Clock } from "./src/time/clock.ts";
export { fixedClock } from "./src/time/clock.ts";
export { createTestDatabase } from "./src/testing/test-database.ts";
export type { LogLine, TestContext, TestContextOptions } from "./src/testing/test-context.ts";
export { createTestContext } from "./src/testing/test-context.ts";
export { composePostgresImage } from "./src/testing/postgres-global-setup.ts";
export { describeModuleConformance } from "./src/testing/module-conformance.ts";
export { describeModuleRuntimeConformance } from "./src/testing/module-runtime-conformance.ts";
