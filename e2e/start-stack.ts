// Starts a stack from its parts. The shared parts, Postgres with the seeded template and the web
// build, start once; a worker stack, a database copied from the template with an API server on it
// and the build served in front of that, starts on top of them, once per E2E worker. `pnpm shoot`
// starts both for its one stack.
import { timed } from "./setup-timing.ts";
import { startApiServer } from "./stack-api.ts";
import { createDatabaseFromTemplate, startSeededPostgres } from "./stack-postgres.ts";
import type { SharedParts, WorkerPorts } from "./stack.ts";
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

/**
 * Stops what started before a failure, then throws the failure: it is the cause worth reporting,
 * so a stop that fails too is not.
 */
async function abandon(stop: Stop, failure: unknown): Promise<never> {
  await stop().catch(() => {});
  throw failure;
}

/** Starts Postgres with the template seeded at `anchor` and builds the web app. */
export async function startSharedParts(anchor: Date): Promise<{ parts: SharedParts; stop: Stop }> {
  // The build and Postgres don't depend on each other, so they start together.
  const [postgres, web] = await timed("shared parts", () =>
    Promise.allSettled([startSeededPostgres(anchor), buildWeb()]),
  );
  // The build stays in the setup cache for the next run, so only Postgres needs stopping.
  if (postgres.status === "rejected") throw postgres.reason;
  if (web.status === "rejected") return abandon(postgres.value.stop, web.reason);
  return {
    parts: { adminUrl: postgres.value.adminUrl, webDir: web.value },
    stop: postgres.value.stop,
  };
}

export interface WorkerStackOptions {
  shared: SharedParts;
  /** A database name not used before in this run. */
  databaseName: string;
  ports: WorkerPorts;
}

export interface WorkerStack {
  webUrl: string;
  apiUrl: string;
  stop: Stop;
}

/** Copies the template into `databaseName` and serves the app on it, on its own ports. */
export async function startWorkerStack(options: WorkerStackOptions): Promise<WorkerStack> {
  const { shared, databaseName, ports } = options;
  const databaseUrl = await timed(`${databaseName} copy`, () =>
    createDatabaseFromTemplate(shared.adminUrl, databaseName),
  );
  const api = await timed(`${databaseName} API server start`, () =>
    startApiServer(databaseUrl, ports.apiPort),
  );
  try {
    const web = await serveWeb(shared.webDir, ports.webPort, ports.apiPort);
    return { webUrl: web.url, apiUrl: api.url, stop: () => stopAll([api.stop, web.stop]) };
  } catch (error) {
    return abandon(api.stop, error);
  }
}

/** Starts one whole stack on `ports` and resolves to its teardown, which stops every part. */
export async function startStack(ports: WorkerPorts, anchor: Date): Promise<Stop> {
  const shared = await startSharedParts(anchor);
  try {
    const worker = await startWorkerStack({
      shared: shared.parts,
      databaseName: "wellkin_e2e",
      ports,
    });
    return () => stopAll([shared.stop, worker.stop]);
  } catch (error) {
    return abandon(shared.stop, error);
  }
}
