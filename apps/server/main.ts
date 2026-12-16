// The Hono server composition root: assembles the registry and serves the capability API.
import { serve } from "@hono/node-server";
import {
  AuthMode,
  connectDatabase,
  createApi,
  createDispatcher,
  createJsonLogger,
  createRegistry,
  randomIds,
  systemClock,
} from "@wellkin/core/server";
import { serverCapabilities } from "./capabilities.ts";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error("DATABASE_URL is not set; copy .env.example to .env");
}

const logger = createJsonLogger();
const { db } = connectDatabase(databaseUrl);
const registry = createRegistry(serverCapabilities);
const dispatcher = createDispatcher({ db, registry, clock: systemClock, ids: randomIds, logger });
// The dev seed and the Finding filer are loaded only under dev auth, so a non-dev server never
// even imports them.
const isDev = process.env.WELLKIN_AUTH === AuthMode.Dev;
const devUsers = isDev ? (await import("@wellkin/dev-seed")).listDevUsers : undefined;
const issueFiling = isDev ? await loadIssueFiling() : undefined;

async function loadIssueFiling() {
  const [{ spawnCommand }, { ghIssueFiler }, { gitRevision }] = await Promise.all([
    import("./command-runner.ts"),
    import("./gh-issue-filer.ts"),
    import("./git-revision.ts"),
  ]);
  return {
    filer: ghIssueFiler({ run: spawnCommand, clock: systemClock }),
    revision: gitRevision(spawnCommand),
  };
}
// Throws before listening when the auth configuration is unsafe.
const app = createApi({
  env: process.env,
  db,
  registry,
  dispatcher,
  ...(devUsers ? { devUsers: () => devUsers(db) } : {}),
  ...(issueFiling ? { issueFiling } : {}),
});

const port = Number(process.env.PORT ?? 3000);
serve({ fetch: app.fetch, port }, (info) => {
  logger.info({ port: info.port }, "server.listening");
});
