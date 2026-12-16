// Public entrypoint (@wellkin/account/seed): dev-only, browser-safe, for the dev seed and its
// switcher. What writes to the database is in @wellkin/account/seed/server.
export type { Names } from "./src/names.ts";
export { fullName } from "./src/names.ts";
export type { SeedAccount } from "./src/seed/seed-account.ts";
