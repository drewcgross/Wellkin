// Starts the real stack once per run: a Postgres container (the Compose image), migrated and
// seeded with every persona at a fixed anchor; the Hono server; and Vite proxying to it.
import { type ChildProcess, spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { PostgreSqlContainer } from "@testcontainers/postgresql";
import { connectDatabase, migrateCore, migrateModules } from "@wellkin/core/server";
import { composePostgresImage } from "@wellkin/core/testing";
import { seedPersonas } from "@wellkin/dev-seed";
import { createServer } from "vite";
import { serverModules } from "../apps/server/modules.ts";
import { E2E_ANCHOR, E2E_API_PORT, E2E_WEB_PORT } from "./stack.ts";

const repoRoot = fileURLToPath(new URL("../", import.meta.url));

async function waitForServer(url: string, server: ChildProcess): Promise<void> {
  const deadline = performance.now() + 30_000;
  while (performance.now() < deadline) {
    if (server.exitCode !== null) throw new Error(`Server exited with ${server.exitCode}`);
    try {
      if ((await fetch(url, { signal: AbortSignal.timeout(1_000) })).ok) return;
    } catch {
      // Not listening yet.
    }
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  throw new Error(`Server did not answer ${url} within 30s`);
}

export default async function globalSetup(): Promise<() => Promise<void>> {
  const postgres = await new PostgreSqlContainer(await composePostgresImage()).start();
  const databaseUrl = postgres.getConnectionUri();

  const { db, close } = connectDatabase(databaseUrl);
  try {
    await migrateCore(db);
    await migrateModules(db, serverModules);
    await seedPersonas(db, { anchor: E2E_ANCHOR });
  } finally {
    await close();
  }

  const server = spawn(process.execPath, ["apps/server/main.ts"], {
    cwd: repoRoot,
    env: {
      ...process.env,
      DATABASE_URL: databaseUrl,
      WELLKIN_AUTH: "dev",
      NODE_ENV: "development",
      PORT: String(E2E_API_PORT),
    },
    stdio: ["ignore", "ignore", "inherit"],
  });
  await waitForServer(`http://localhost:${E2E_API_PORT}/api/dev/users`, server);

  // apps/web/vite.config.ts proxies /api to PORT.
  process.env.PORT = String(E2E_API_PORT);
  const vite = await createServer({
    root: fileURLToPath(new URL("../apps/web/", import.meta.url)),
    logLevel: "error",
    server: { port: E2E_WEB_PORT, strictPort: true },
  });
  await vite.listen();

  return async () => {
    await vite.close();
    server.kill();
    await postgres.stop();
  };
}
