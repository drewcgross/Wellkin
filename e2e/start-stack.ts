// Starts one whole stack from its parts: Postgres with the seeded template, a working database
// copied from it, the API server on that database, and the web build served in front of it.
// Shared by the E2E global setup and `pnpm shoot`.
import { startApiServer } from "./stack-api.ts";
import { createDatabaseFromTemplate, startSeededPostgres } from "./stack-postgres.ts";
import { buildWeb, serveWeb } from "./stack-web.ts";

export interface StackOptions {
  apiPort: number;
  webPort: number;
  anchor: Date;
}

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

/** Starts the stack and resolves to its teardown, which stops every part. */
export async function startStack({ apiPort, webPort, anchor }: StackOptions): Promise<Stop> {
  const stops: Stop[] = [];
  try {
    // The build and Postgres don't depend on each other, so they start together.
    const [postgres, web] = await Promise.allSettled([startSeededPostgres(anchor), buildWeb()]);
    if (postgres.status === "fulfilled") stops.push(postgres.value.stop);
    if (web.status === "fulfilled") stops.push(web.value.remove);
    if (postgres.status === "rejected") throw postgres.reason;
    if (web.status === "rejected") throw web.reason;

    const databaseUrl = await createDatabaseFromTemplate(postgres.value.adminUrl, "wellkin_e2e");
    const api = await startApiServer(databaseUrl, apiPort);
    stops.push(api.stop);
    stops.push((await serveWeb(web.value.dir, webPort, apiPort)).stop);
  } catch (error) {
    await stopAll(stops).catch(() => {});
    throw error;
  }
  return () => stopAll(stops);
}
