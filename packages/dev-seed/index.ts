// Public entrypoint of @wellkin/dev-seed: dev-only persona data (issue #21, "Seed"). Never
// imported by production code; the server loads it only under dev auth.
export type { Persona } from "./src/personas.ts";
export { PersonaKey, personas, personaUserId } from "./src/personas.ts";
export type { SeedOptions, SeedReport } from "./src/seed.ts";
export { seedPersonas } from "./src/seed.ts";
export { listDevUsers } from "./src/dev-users.ts";
export { parseSeedArgs } from "./src/seed-args.ts";
