import type { Hono } from "hono";
import type { Dispatcher } from "../capability/dispatcher.ts";
import type { CapabilityRegistry } from "../capability/registry.ts";
import type { Database } from "../db/database.ts";
import { type AuthEnv, AuthMode, authModeFrom } from "./auth-mode.ts";
import { createHttpApp } from "./http-app.ts";
import { devPrincipalResolver, type PrincipalResolver } from "./principal.ts";

export interface ApiDeps {
  env: AuthEnv;
  db: Database;
  registry: CapabilityRegistry;
  dispatcher: Dispatcher;
}

/**
 * The HTTP API a composition root serves. Throws at startup when the auth configuration is
 * unsafe, so the dev resolver is only ever mounted under `WELLKIN_AUTH=dev`.
 */
export function createApi(deps: ApiDeps): Hono {
  const resolvers: Record<AuthMode, () => PrincipalResolver> = {
    [AuthMode.Dev]: () => devPrincipalResolver(deps.db),
  };
  const resolvePrincipal = resolvers[authModeFrom(deps.env)]();
  return createHttpApp({ registry: deps.registry, dispatcher: deps.dispatcher, resolvePrincipal });
}
