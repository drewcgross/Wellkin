// The stack's API part: the Hono server as a child process, in dev auth so the personas can be
// switched to.
import { type ChildProcess, spawn } from "node:child_process";
import { once } from "node:events";
import { fileURLToPath } from "node:url";

const repoRoot = fileURLToPath(new URL("../", import.meta.url));
const START_TIMEOUT_MS = 30_000;
const STOP_TIMEOUT_MS = 10_000;

async function waitForServer(url: string, server: ChildProcess): Promise<void> {
  const deadline = performance.now() + START_TIMEOUT_MS;
  while (performance.now() < deadline) {
    if (server.exitCode !== null) throw new Error(`Server exited with ${server.exitCode}`);
    try {
      if ((await fetch(url, { signal: AbortSignal.timeout(1_000) })).ok) return;
    } catch {
      // Not listening yet.
    }
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  throw new Error(`Server did not answer ${url} within ${START_TIMEOUT_MS / 1000}s`);
}

/** Kills `child` and waits for it to exit. A plain kill also ends a child on Windows. */
async function stopProcess(child: ChildProcess): Promise<void> {
  if (child.exitCode !== null || child.signalCode !== null) return;
  const exited = once(child, "exit");
  child.kill();
  await Promise.race([
    exited,
    new Promise((_, reject) => {
      setTimeout(() => reject(new Error("API server did not exit")), STOP_TIMEOUT_MS).unref();
    }),
  ]);
}

export interface ApiServer {
  url: string;
  stop: () => Promise<void>;
}

/** Starts the API server on `databaseUrl` and `port`, resolving once it answers. */
export async function startApiServer(databaseUrl: string, port: number): Promise<ApiServer> {
  const server = spawn(process.execPath, ["apps/server/main.ts"], {
    cwd: repoRoot,
    env: {
      ...process.env,
      DATABASE_URL: databaseUrl,
      WELLKIN_AUTH: "dev",
      NODE_ENV: "development",
      PORT: String(port),
    },
    stdio: ["ignore", "ignore", "inherit"],
  });
  const stop = () => stopProcess(server);
  const url = `http://localhost:${port}`;
  try {
    await waitForServer(`${url}/api/dev/users`, server);
  } catch (error) {
    await stop();
    throw error;
  }
  return { url, stop };
}
