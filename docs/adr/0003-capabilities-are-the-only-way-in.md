# Capabilities are the only way in

The website and, later, agents read and change a user's data only by invoking capabilities. Every capability is declared once (id, query or command, description, input/output schemas, handler), and core derives everything else from the registry: HTTP routes, the OpenAPI document, the typed web client, and later the agent tool surface. So the UI has no private path that agents lack, and agents need no per-capability work to get access.

The UI must not:

- use React Router loaders/actions or server functions that reach the database or server logic directly;
- call UI-only endpoints or capabilities shaped around a screen ("getCardData");
- depend on server-held UI state;
- have queries with side effects;
- put a user id in capability input (the subject user comes from context, the principal is separate);
- expect formatted values in output (outputs are raw: canonical `Quantity { value, unit }`, ISO UTC instants, ids).

CI import rules enforce this: `/web` code imports only the generated client and core web primitives, never server code.

## Considered Options

- **Framework loaders/actions with direct DB access**: rejected. It's the quickest route for the UI, but it leaves a second, unauthorized, unaudited path that agents can't use and that drifts from the capabilities.
- **Hand-designed REST routes per module**: rejected. Each route would need its own authorization, audit, and agent mapping, and the API surface could drift from the capability registry.

## Consequences

- Every user-facing feature, dashboard cards included, needs a capability that makes sense on its own, including to an agent.
- Every change passes through one authorization hook and carries a principal, an `invocationId` and a `correlationId`, so "was this the user or an agent?" can always be answered from history rows.
- Some screens make more than one call where a bespoke endpoint would make one.

## Amendment: dev tooling exemption

Dev tooling is exempt, and exists only when `WELLKIN_AUTH=dev` (refused in production):

- `/api/dev/*` routes (e.g. listing personas for the dev user-switcher) live outside the capability registry: not in OpenAPI, the generated client, or the future agent tool surface. Only the dev-tools package may call them.
- The dev seed writes directly to each module's own schema rather than through capabilities, so it can create states capabilities can't (e.g. years of backdated history). It still sets a `seed` principal so history triggers stamp rows, and validates rows with the module's domain validators. It never runs against a deployed database; deployed data changes only via migrations.

Why: these are greenfield development and evaluation aids. Putting them in the registry would leak cross-user and dev-only operations into the agent surface. Detail: [Dev user-switcher and seed data](https://github.com/drewcgross/Wellkin/issues/10).
