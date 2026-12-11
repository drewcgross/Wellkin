// Server-only entrypoint of @wellkin/core: persistence and server-side primitives.
export type { Database, DatabaseConnection } from "./src/db/database.ts";
export { connectDatabase, migrateCore } from "./src/db/database.ts";
export type { IdGenerator } from "./src/ids/ids.ts";
export { randomIds } from "./src/ids/ids.ts";
export type { Clock } from "./src/time/clock.ts";
export { systemClock } from "./src/time/clock.ts";
export type { Transaction } from "./src/db/database.ts";
export type { Logger } from "./src/log/logger.ts";
export { jsonLogger } from "./src/log/logger.ts";
export type { Decision } from "./src/capability/authorize.ts";
export { authorize } from "./src/capability/authorize.ts";
export type {
  Capability,
  CapabilityContext,
  CapabilityDefinition,
  Principal,
  Subject,
} from "./src/capability/capability.ts";
export {
  CapabilityKind,
  CapabilityScope,
  defineCapability,
  PrincipalKind,
} from "./src/capability/capability.ts";
export { coreCapabilities } from "./src/capability/core-capabilities.ts";
export type { Dispatcher, DispatcherDeps, Invocation } from "./src/capability/dispatcher.ts";
export { createDispatcher } from "./src/capability/dispatcher.ts";
export type { CapabilityRegistry } from "./src/capability/registry.ts";
export { createRegistry } from "./src/capability/registry.ts";
