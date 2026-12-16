import type { Hono } from "hono";
import type { Dispatcher } from "../capability/dispatcher.ts";
import type { CapabilityRegistry } from "../capability/registry.ts";
import type { Database } from "../db/database.ts";
import { DEV_USERS_PATH, type DevUser } from "../dev/dev-api.ts";
import type { IssueFiling } from "../dev/issue-filer.ts";
import { type AuthEnv, AuthMode, authModeFrom } from "./auth-mode.ts";
import { devFindingsRoutes } from "./dev-findings-route.ts";
import { createHttpApp } from "./http-app.ts";
import { devPrincipalResolver } from "./principal.ts";

export interface ApiDeps {
  env: AuthEnv;
  db: Database;
  registry: CapabilityRegistry;
  dispatcher: Dispatcher;
  /**
   * Dev only: lists the users the dev user-switcher offers, served at `GET /api/dev/users`
   * under `WELLKIN_AUTH=dev` and never otherwise. Omitted, nothing is served there.
   */
  devUsers?: () => Promise<readonly DevUser[]>;
  /**
   * Dev only: files Findings from the DEV toolbar as GitHub issues, served at
   * `POST /api/dev/findings` and `GET /api/dev/tickets` under `WELLKIN_AUTH=dev` and never
   * otherwise. Omitted, nothing is served there.
   */
  issueFiling?: IssueFiling;
}

/**
 * The HTTP API a composition root serves. Throws at startup when the auth configuration is
 * unsafe, so the dev resolver and `/api/dev/*` are only ever mounted under `WELLKIN_AUTH=dev`.
 */
export function createApi(deps: ApiDeps): Hono {
  const modes: Record<AuthMode, () => Hono> = {
    [AuthMode.Dev]: () => {
      const app = createHttpApp({
        registry: deps.registry,
        dispatcher: deps.dispatcher,
        resolvePrincipal: devPrincipalResolver(deps.db),
      });
      const { devUsers } = deps;
      // Unauthenticated by design: the switcher needs the list before any user is chosen.
      if (devUsers) app.get(DEV_USERS_PATH, async (c) => c.json(await devUsers()));
      if (deps.issueFiling) app.route("/", devFindingsRoutes(deps.issueFiling));
      return app;
    },
  };
  return modes[authModeFrom(deps.env)]();
}
