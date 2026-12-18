// Starts a stack from its parts. The shared parts, Postgres with the seeded template and the web
// build, start once; a worker stack, a database copied from the template with an API server on it
// and the build served in front of that, starts on top of them, once per E2E worker. `pnpm shoot`
// starts both for its one stack.
import { startApiServer } from "./stack-api.ts";
import { createDatabaseFromTemplate, startSeededPostgres } from "./stack-postgres.ts";
import { buildWeb, serveWeb } from "./stack-web.ts";

type Stop = () => Promise<void>;

/** Runs every stop, most recently started first, even when one fails; then throws the first failure. */
async function stopAll(stops: readonly Stop[]): Promise<void> {
  const results = [];
  for (const stop of stops.toReversed()) {
    results.push(
      await stop().then(
        () => null,
        (error: unknown) => ({ error }),
      ),
    );
  }
  const failed = results.find((result) => result !== null);
  if (failed) throw failed.error;
}

export interface SharedParts {
  /** Connection URL from which databases are copied from the seeded template. */
  adminUrl: string;
  /** The web build's directory. */
  webDir: string;
  stop: Stop;
}

/** Starts Postgres with the template seeded at `anchor` and builds the web app. */
export async function startSharedParts(anchor: Date): Promise<SharedParts> {
  // The build and Postgres don't depend on each other, so they start together.
  const [postgres, web] = await Promise.allSettled([startSeededPostgres(anchor), buildWeb()]);
  const stops: Stop[] = [];
  if (postgres.status === "fulfilled") stops.push(postgres.value.stop);
  if (web.status === "fulfilled") stops.push(web.value.remove);
  const stop = () => stopAll(stops);
  if (postgres.status === "rejected") {
    await stop().catch(() => {});
    throw postgres.reason;
  }
  if (web.status === "rejected") {
    await stop().catch(() => {});
    throw web.reason;
  }
  return { adminUrl: postgres.value.adminUrl, webDir: web.value.dir, stop };
}

export interface WorkerStackOptions {
  adminUrl: string;
  webDir: string;
  /** A database name not used before in this run. */
  databaseName: string;
  apiPort: number;
  webPort: number;
}

export interface WorkerStack {
  webUrl: string;
  apiUrl: string;
  stop: Stop;
}

/** Copies the template into `databaseName` and serves the app on it, on its own ports. */
export async function startWorkerStack(options: WorkerStackOptions): Promise<WorkerStack> {
  const { adminUrl, webDir, databaseName, apiPort, webPort } = options;
  const databaseUrl = await createDatabaseFromTemplate(adminUrl, databaseName);
  const api = await startApiServer(databaseUrl, apiPort);
  try {
    const web = await serveWeb(webDir, webPort, apiPort);
    return { webUrl: web.url, apiUrl: api.url, stop: () => stopAll([api.stop, web.stop]) };
  } catch (error) {
    await api.stop().catch(() => {});
    throw error;
  }
}

export interface StackOptions {
  apiPort: number;
  webPort: number;
  anchor: Date;
}

/** Starts one whole stack and resolves to its teardown, which stops every part. */
export async function startStack({ apiPort, webPort, anchor }: StackOptions): Promise<Stop> {
  const shared = await startSharedParts(anchor);
  try {
    const { adminUrl, webDir } = shared;
    const worker = await startWorkerStack({
      adminUrl,
      webDir,
      databaseName: "wellkin_e2e",
      apiPort,
      webPort,
    });
    return () => stopAll([shared.stop, worker.stop]);
  } catch (error) {
    await shared.stop().catch(() => {});
    throw error;
  }
}
