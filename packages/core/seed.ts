// Dev-only entrypoint of @wellkin/core: the core internals the dev seed writes through
// (issue #21: v1 has no user-create capability; users are created by the seed). Never imported
// by production code.
export type { Database, Transaction } from "./src/db/database.ts";
export type { IdGenerator } from "./src/ids/ids.ts";
export { randomIds } from "./src/ids/ids.ts";
export { uuidV5 } from "./src/ids/uuid-v5.ts";
export type { Clock } from "./src/time/clock.ts";
export { fixedClock } from "./src/time/clock.ts";
export type { Tracing } from "./src/capability/tracing.ts";
export { setTracing } from "./src/capability/tracing.ts";
export { PrincipalKind } from "./src/capability/principal.ts";
export type { SeedRun } from "./src/seed/seed-run.ts";
export { runSeed } from "./src/seed/seed-run.ts";
export type { NewUser } from "./src/user/user-store.ts";
export { findUsersByIds, insertUserIfAbsent } from "./src/user/user-store.ts";
export { UnitSystem } from "./src/user/user.ts";
export { grantAdministrator } from "./src/administrator/administrator-grant.ts";
