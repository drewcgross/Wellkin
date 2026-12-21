import { defineConfig } from "drizzle-kit";

// Generates the module's migrations from its schema: `pnpm --filter @wellkin/training db:generate`.
export default defineConfig({
  dialect: "postgresql",
  schema: "./src/server/schema.ts",
  out: "./migrations",
  schemaFilter: ["mod_training"],
});
