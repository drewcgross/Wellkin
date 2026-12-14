// Public entrypoint of @wellkin/client: the typed client every SPA and module /web call goes
// through (ADR 0003). The types and routes are generated; everything under src/ is internal.
import { type CapabilityClientOptions, createCapabilityClient } from "@wellkin/core";
import type { WellkinClient } from "./src/client-context.tsx";
import { type Capabilities, capabilityRoutes } from "./src/capabilities.gen.ts";

export type { Capabilities } from "./src/capabilities.gen.ts";
export type { WellkinClient } from "./src/client-context.tsx";

export function createClient(options?: CapabilityClientOptions): WellkinClient {
  return createCapabilityClient<Capabilities>(capabilityRoutes, options);
}

export { ClientProvider, FailedResult, useClient, valueOf } from "./src/client-context.tsx";
