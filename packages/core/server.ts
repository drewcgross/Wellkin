// Server-only entrypoint of @wellkin/core: persistence and server-side primitives.
export type { Database, DatabaseConnection } from "./src/db/database.ts";
export { connectDatabase, migrateCore } from "./src/db/database.ts";
export type { IdGenerator } from "./src/ids/ids.ts";
export { randomIds } from "./src/ids/ids.ts";
export type { Clock } from "./src/time/clock.ts";
export { systemClock } from "./src/time/clock.ts";
