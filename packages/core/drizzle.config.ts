import { defineConfig } from "drizzle-kit";

// Generates core's migrations from its schema: `pnpm --filter @wellkin/core db:generate`.
export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./migrations",
  schemaFilter: ["core"],
});
