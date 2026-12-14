# Capabilities are exposed as RPC over HTTP

Every capability is served as `POST /api/capabilities/<id with "." replaced by "/">` (e.g. `modules.biometrics.recordReadings` → `POST /api/capabilities/modules/biometrics/recordReadings`), taking its input as a JSON body and always returning the full Result envelope as JSON, with the HTTP status mirroring it. Queries are POST too. We chose this because the HTTP layer is only a generated adapter over the capability registry (ADR 0003): the dispatcher (principal resolution, authorization, validation, transaction, tracing) is the single control point, capabilities are domain intents rather than resources, and the only HTTP consumer is the generated SPA client, with agents arriving through their own adapter (MCP). One Zod input schema then serves HTTP, OpenAPI and agents unchanged.

## Considered Options

- **GET for queries with query-string params**: rejected. Query-string values are strings, so query input schemas would need coercion (`z.coerce.*`, `z.stringbool`) and would drift from the plain-JSON shape agents send.
- **GET with `?input=<json>` (tRPC style)**: rejected. The OpenAPI document shows one opaque string parameter, hiding the input schema from agents and tooling.
- **REST resources as the core contract, with intents layered on top**: rejected. Composite intents would span several calls (breaking one command = one transaction), authorization would attach to resources rather than intents, and agents would be handed CRUD.
- **Resource-oriented HTTP bindings over capabilities** (Google AIP / gRPC-transcoding style: `GET /readings/{id}`, `POST /goals/{id}:close`): deferred, not rejected. It keeps the dispatcher as the control point but needs an HTTP binding per capability and reintroduces string coercion for GET. It becomes worth it if a public or third-party HTTP API is ever planned.
- **Dotted id verbatim in the path** (Slack/gRPC style): rejected in favour of slashes, which group by prefix in logs, metrics and middleware and avoid tools mistaking `.get` for a file extension. The id stays dotted everywhere else.

## Consequences

- No HTTP caching or GET semantics; TanStack Query caches client-side, and query safety is carried by the registry `kind` (exposed in OpenAPI as `x-wellkin-kind`).
- Switching to resource-oriented bindings later is a generator change plus client regeneration: `/web` imports only the generated client, so no call sites change.
- No policy, auth or orchestration may live in the transport layer; future transports get every control point by going through the dispatcher.
