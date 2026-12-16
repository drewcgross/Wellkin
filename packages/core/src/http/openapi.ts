import { createRoute, OpenAPIHono, type RouteConfig, z } from "@hono/zod-openapi";
import type { Capability } from "../capability/capability.ts";
import type { CapabilityRegistry } from "../capability/registry.ts";
import { ErrorCode } from "../capability/result.ts";
import { DEV_USER_HEADER } from "./headers.ts";

export const CAPABILITY_PREFIX = "/api/capabilities";

/** `core.prefs.get` → `/api/capabilities/core/prefs/get`. */
export function capabilityPath(capabilityId: string): string {
  return `${CAPABILITY_PREFIX}/${capabilityId.replaceAll(".", "/")}`;
}

const CORE_TAG = "core";

/**
 * `modules.biometrics.logReading` → `biometrics`, `system.content.listOwners` →
 * `system.content`; anything outside a module is `core`.
 */
function tagOf(capabilityId: string): string {
  const [prefix, moduleId] = capabilityId.split(".");
  if (moduleId === undefined) return CORE_TAG;
  if (prefix === "modules") return moduleId;
  if (prefix === "system") return `system.${moduleId}`;
  return CORE_TAG;
}

const failure = z
  .object({
    ok: z.literal(false),
    error: z.object({
      code: z.enum(ErrorCode),
      message: z.string().meta({ description: "Developer English; never shown to users." }),
      details: z.unknown().optional(),
    }),
  })
  .openapi("Failure");

function envelope(description: string, schema: z.ZodType) {
  return { description, content: { "application/json": { schema } } };
}

/**
 * The route a capability is served at and documented by (ADR 0005). Request validation is
 * left to the dispatcher, the single control point, so the transport never answers a bad
 * body with anything but the Result envelope.
 */
export function capabilityRoute(capability: Capability): RouteConfig {
  return createRoute({
    method: "post",
    path: capabilityPath(capability.id),
    operationId: capability.id,
    summary: capability.id,
    tags: [tagOf(capability.id)],
    description: capability.description,
    "x-wellkin-kind": capability.kind,
    request: {
      body: { required: true, content: { "application/json": { schema: capability.input } } },
    },
    responses: {
      "2XX": envelope(
        "The capability succeeded (201 when a create made something new).",
        z.object({
          ok: z.literal(true),
          value: capability.output,
          meta: z.record(z.string(), z.unknown()).optional(),
        }),
      ),
      "4XX": envelope("The capability failed with a contract error code.", failure),
      "5XX": envelope("The capability is unavailable or failed internally.", failure),
    },
  });
}

export const OPENAPI_INFO = {
  title: "Wellkin capability API",
  version: "1",
  description:
    "Every capability as RPC over HTTP (ADR 0005). Generated from the capability registry; never edit by hand.",
};

/** The OpenAPI document of a registry. Generated, never hand-written. */
export function openApiDocument(registry: CapabilityRegistry) {
  const app = new OpenAPIHono();
  // v1 has only dev auth (ADR 0003 amendment); real auth replaces this scheme.
  app.openAPIRegistry.registerComponent("securitySchemes", DEV_USER_SCHEME, {
    type: "apiKey",
    in: "header",
    name: DEV_USER_HEADER,
    description: "Dev only (`WELLKIN_AUTH=dev`): the acting user's id.",
  });
  for (const capability of registry.list()) {
    app.openAPIRegistry.registerPath(capabilityRoute(capability));
  }
  return app.getOpenAPI31Document({
    openapi: "3.1.0",
    info: OPENAPI_INFO,
    // Same-origin: the SPA reaches the API through its own `/api` proxy.
    servers: [{ url: "/" }],
    security: [{ [DEV_USER_SCHEME]: [] }],
  });
}

const DEV_USER_SCHEME = "devUser";
