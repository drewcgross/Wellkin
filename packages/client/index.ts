// Public entrypoint of @wellkin/client: the typed client every SPA and module /web call goes
// through (ADR 0003). The types and routes are generated; everything under src/ is internal.
import {
  type CapabilityClient,
  type CapabilityClientOptions,
  createCapabilityClient,
} from "@wellkin/core";
import { type Capabilities, capabilityRoutes } from "./src/capabilities.gen.ts";

export type { Capabilities } from "./src/capabilities.gen.ts";

export type WellkinClient = CapabilityClient<Capabilities>;

export function createClient(options?: CapabilityClientOptions): WellkinClient {
  return createCapabilityClient<Capabilities>(capabilityRoutes, options);
}
