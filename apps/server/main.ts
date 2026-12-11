// The Hono server composition root: assembles the registry and serves the capability API.
// Wellness modules' capabilities join `coreCapabilities` here once they exist.
import { serve } from "@hono/node-server";
import {
  connectDatabase,
  coreCapabilities,
  createApi,
  createDispatcher,
  createJsonLogger,
  createRegistry,
  randomIds,
  systemClock,
} from "@wellkin/core/server";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error("DATABASE_URL is not set; copy .env.example to .env");
}

const logger = createJsonLogger();
const { db } = connectDatabase(databaseUrl);
const registry = createRegistry(coreCapabilities);
const dispatcher = createDispatcher({ db, registry, clock: systemClock, ids: randomIds, logger });
// Throws before listening when the auth configuration is unsafe.
const app = createApi({ env: process.env, db, registry, dispatcher });

const port = Number(process.env.PORT ?? 3000);
serve({ fetch: app.fetch, port }, (info) => {
  logger.info({ port: info.port }, "server.listening");
});
