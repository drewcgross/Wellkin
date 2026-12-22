# Coding standards

Every change follows these rules. Vocabulary follows `GLOSSARY.md`.

## General engineering

### Keep files under 5,000 tokens

```sh
sh scripts/check-file-tokens.sh packages/core/src/units/convert.ts   # fails above 5,000 tokens (bytes / 4)
```

Split along cohesive responsibilities, never arbitrarily to dodge the limit. The pre-commit hook enforces it, because an agent reads and edits a small file in one go.

### A comment explains why

```ts
// Exact by definition (international avoirdupois pound, 1959).
const KILOGRAMS_PER_POUND = 0.45359237;
```

Name and extract until a comment is unnecessary. Comments carry constraints, decisions, or behaviour the code cannot express; document public contracts, preconditions, units, and side effects. Comments that restate the code go stale.

When a comment is needed, it stands on its own. It cites a source only when the source adds lasting value, and only one a reader can open: an issue, an ADR, a glossary term. Names, test titles and comments describe behaviour, not the ticket or spec that asked for it. `pnpm refs` rejects citations of documents outside the repo.

### Introduce abstractions deliberately

```ts
export function recordReadings(ctx: CapabilityContext, input: RecordReadingsInput) {
  /* one capability owns recording readings */
}
// not: class GenericEntityService<TReadingStrategy> { … }
```

An abstraction must encapsulate a meaningful responsibility, enforce a boundary, or address demonstrated or foreseeable complexity. Look for an existing capability first. Extract shared behaviour by responsibility, not superficial similarity.

### Dependencies must earn their place

```ts
const label = String(count).padStart(4, "0"); // the standard library does this; no package for it
```

Weigh functional value against maintenance cost and security exposure. Use the existing stack for what it already provides.

## Architectural boundaries

### A consumer does not access a module's internals

```ts
import { convertQuantity } from "@wellkin/core"; // through the public entrypoint
// not: import { convertQuantity } from "@wellkin/core/src/units/convert.ts";
```

Duplicating a module's behaviour from outside bypasses its invariants and its tests. Entry layers never reach a module's persistence directly. A package's root files are its public entrypoints and `src/` is internal (ADR 0006); dependency-cruiser enforces this in `pnpm check`.

### Separate implementation from its consumers

```ts
// The generated HTTP adapter only translates; the dispatcher and handler own the behaviour.
app.post(route, async (c) => {
  const result = await dispatcher.invoke(capabilityId, await c.req.json(), principalFrom(c));
  return c.json(result, statusFor(result));
});
```

Entry layers (HTTP adapters, CLI commands, the future MCP adapter) translate inputs into capability invocations and results into outputs. Business logic never depends on transport or presentation. Share contracts and validation schemas, not persistence models.

### Define authoritative values once

```ts
export const GoalState = { Active: "active", Closed: "closed" } as const;
if (goal.state === GoalState.Closed) return;
```

Enumerations, constants, reference data (the measurement catalogue), and contracts each have one authoritative definition. Behaviour keys on stable identifiers (`body-fat`), not display values ("Body fat").

### Do not manually modify generated artifacts

```sh
# edit the capability definition, then regenerate the OpenAPI document and client
# not: hand-edit the generated client
```

Change the source definition and regenerate. Artifacts generated as editable starting points (an unreleased migration) are not generated outputs.

## Error handling and validation

### Fail through the language's error channel

```ts
// In a capability handler:
if (!reading) throw new CapabilityError("not_found", { readingId: input.id });
// not: return { ok: false, error: { code: "not_found" } } from the handler

// The dispatcher (the entry layer) catches CapabilityError and builds the Result envelope;
// any other thrown error becomes `internal`, is logged, and never leaks.
```

An operation that cannot continue fails through `throw` with a typed error. An error-shaped success value is a second path every caller can forget. The capability Result envelope is the wire contract, built only at the dispatcher. Outcomes the contract defines (an idempotent create `replayed`) are not failures.

### Parse untrusted input with a schema at the boundary

```ts
const input = recordReadingsInput.parse(body); // typed from here on
```

Parse with Zod once per trust boundary (the dispatcher validates every capability input), then trust the typed value. Coerce through the schema, covering missing, empty, malformed, and out-of-range values. Client-side validation does not replace server-side validation.

### Enforce invariants at the appropriate layer

```ts
// boundary: Zod (shape) → module: value within the measurement's limits → database: FK reading.measurement_id
```

Structural validation sits at trust boundaries, business invariants in their owning module, persistence invariants in database constraints. One layer's check does not discharge another's.

### External operations have defined failure behaviour

```ts
const response = await fetch(url, { signal: AbortSignal.any([ctx.signal, AbortSignal.timeout(5_000)]) });
// retry only if the request is idempotent (e.g. a create carrying a client-supplied id)
```

Every external call has a time bound, cancellation, and error handling. Retry only when repeating is safe or duplicates are prevented.

## Data semantics

### Units are part of the data contract

```ts
const reading: Quantity<MassUnit> = { value: 82.4, unit: "kg" }; // canonical unit, never a bare number
```

Quantities carry unambiguous units. Store canonical units (kg, cm, percent) and convert at defined boundaries with core's units library; the user's unit system never changes what is recorded.

### Unknown is not zero

```ts
const latest: Quantity<MassUnit> | null = readings[0]?.value ?? null; // null = never logged, not 0 kg
```

Missing, unknown, unrecorded, and zero mean different things. Never substitute one for another to simplify code.

### Time has explicit semantics

```ts
interface Reading {
  takenAt: Instant; // ISO UTC instant
}
interface Goal {
  deadline: PlainDate | null; // a calendar date in the user's timezone
}
const timeZone = user.timeZone; // "Pacific/Auckland"
```

Distinguish instants, calendar dates, durations, and recurring schedules, and keep the timezone needed to interpret them. Day boundaries use the user's timezone. A calendar day is not always 24 hours.

### Inject the clock

```ts
const isFuture = (takenAt: Date, now: Date) => takenAt.getTime() > now.getTime() + 5 * 60_000;
isFuture(input.takenAt, ctx.clock.now()); // not: new Date() inside the module
```

Behaviour that depends on the current time receives the time or a clock (`ctx.clock`). Incidental timestamps, such as log lines, are exempt.

### Derive, do not store

```ts
const met = latest !== null && meetsTarget(latest, goal); // derived on read, never a stored "met" state
```

Derive values from authoritative data. Persist a derived value only for an explicit requirement, with defined consistency or snapshot semantics.

## Testing and verification

### Arrange tests through the module under test

```ts
const recorded = await ctx.invoke("modules.biometrics.recordReadings", recordingOf("weight", 82, "kg"));
await ctx.invoke("modules.biometrics.deleteReading", { id: recorded.readings[0].id, expectedVersion: 1 });
```

Arrange and assert through capabilities and public entrypoints. When state must be built directly, use module-owned seed builders. Never widen a production interface just for tests.

### Test a path across all the data it handles

```ts
test("Long history has readings of every recordable measurement", async () => { /* … */ });
// not: test("Long history has readings of every measurement spec #51 adds", …)
```

Derive the inputs from the authoritative source (the catalogue, the registry), not the subset one change added. One test then covers what later changes add, and its title stays true.

### A fixture value says why it was chosen

```ts
import { StoryTimeZone } from "../../../../.storybook/time-zones.ts";
const prefs = { unitSystem: "metric", timeZone: StoryTimeZone.Kathmandu } as const;
```

A value picked to expose an edge (a timezone, an instant, a PRNG seed) is a shared, named fixture whose definition states the edge. Lint enforces it for story timezones.

### A defect fix preserves the knowledge gained

```ts
test("a date-only reading lands at 12:00 in the user's timezone across DST", () => {
  /* fails before the fix */
});
```

Reproduce the failure in a regression test, then fix it, so the bug cannot quietly return.

### Assertions must distinguish correct from incorrect behaviour

```ts
expect(convertQuantity({ value: 1, unit: "lb" }, "kg").value).toBe(0.45359237);
// not: expect(result).toBeDefined()
```

Verify meaningful outcomes, not that code ran. Mutation testing (Stryker, on demand) measures whether assertions bite; neither coverage nor mutation score alone proves correctness.

### A control's every press is tested by what the user sees

```ts
await userEvent.click(showIt);
await userEvent.click(showIt); // the second press, not only the first
await expect(showIt).toHaveTextContent("Show it");
// and: Save on an unchanged entry reports nothing removed
```

A control that changes the screen (toggle, save, discard, dismiss) has an interaction test, a story play function or an e2e step, that presses it and asserts what the user then sees. Cover the second press and the press with nothing changed, where the bugs hide.

### Do not weaken verification to make a change pass

```sh
# pnpm check fails → investigate the cause
# not: test.skip, an oxlint-disable comment, or a loosened rule
```

Disabling tests, weakening assertions, suppressing rules, or lowering thresholds needs its own justification, separate from the change it would unblock.

## Security and privacy

Applies because Wellkin holds user data and has development user switching.

### Authorize every protected operation

```ts
// Inside the dispatcher, before every handler; modules contain no auth code.
const decision = authorize(principal, subject, capability);
if (!decision.allowed) throw new CapabilityError("forbidden");
```

Resolving the principal establishes identity; authorization evaluates current authoritative state. Every capability invocation passes the one `authorize` hook. An earlier check does not authorize a later operation.

### Scope operations to the authenticated identity

```ts
const readings = await db.query.reading.findMany({ where: eq(reading.userId, ctx.userId) });
// not: a userId taken from capability input
```

Take the principal from `resolvePrincipal` and the subject user from context, never from client-supplied input: capability input never contains a user id (ADR 0003). Scope data access to authorized records; filtering in the UI protects nothing. An idempotent create whose id belongs to another user fails with `not_found`, never `conflict`: a user can't learn what ids other users have.

### Keep secrets on the server

```ts
const databaseUrl = process.env.DATABASE_URL; // read only in server-side code
```

Secrets reach only server-side code: never the SPA bundle, logs, responses, fixtures, or committed configuration. `.env` files stay out of git. The import boundary (`/web` never imports `/server`) enforces it.

### Logs are not a secondary data store

```ts
logger.info({ capabilityId, invocationId, correlationId, outcome }, "capability.invoked");
// not: logger.info({ input }) — readings and notes are user data
```

Log structured operational events. Keep credentials, user data (values, notes), and whole request or response bodies out. Diagnostic value does not justify retention on its own.

### User-entered text is normalized and checked at the capability boundary

```ts
const input = z.object({ firstName: userText({ max: 100 }).optional() });
// not: z.string() — it allows control characters and unnormalized text
```

Every user-entered text field uses core's shared user-text schema in capability input. The schema normalizes the text to Unicode NFC and trims it. It rejects C0 and C1 control characters (newlines and tabs too, except in fields declared multi-line) and bidirectional override and isolate characters (U+202A–U+202E, U+2066–U+2069). It allows zero-width joiners and non-joiners, which some scripts and emoji need, and it stores blank text as absent. Forms run the same schema for immediate feedback, but the capability's check is the one that counts. User text is always rendered as text, never as HTML.

### Development conveniences must not weaken production security

```ts
if (env.WELLKIN_AUTH === "dev") {
  if (env.NODE_ENV === "production") throw new Error("Dev auth is refused in production");
  app.route("/api/dev", devRoutes);
}
```

The dev user-switcher, `/api/dev/*` and the dev seed never ship to production (ADR 0003 amendment). Use synthetic persona data for development, tests, docs, and demos.

## Persistence

Applies because Wellkin owns a Postgres database. Each module owns its `mod_<id>` schema.

### Wrap related writes in an ACID-compliant transaction

```ts
// The dispatcher opens one transaction per command; the handler writes inside it.
await db.transaction(async (tx) => {
  await setPrincipalAndTracing(tx, ctx);
  await tx.insert(reading).values(row);
});
```

Writes that succeed or fail together share one transaction. One command is one transaction. Use an isolation level and concurrency controls (`expectedVersion`) strong enough for its invariants.

### Do not perform avoidable queries in a loop

```ts
const latest = await tx.select().from(reading).where(inArray(reading.measurementId, measurementIds));
// not: for (const id of measurementIds) await tx.select()…
```

Use joins, set-based queries, or bounded batches. Per-item queries in a loop need a stated reason.

### Limit retrieval from growing datasets

```ts
const page = await listReadings({ measurement: "weight", cursor, limit: 50 }); // { items, nextCursor }
```

Bound every read of a dataset that grows: cursor lists with a core-capped `limit`, or capped range queries (`metricValues`). An unbounded read needs a stated reason.

### Soft-delete database records

```sql
UPDATE mod_biometrics.reading SET deleted_at = now(), version = version + 1 WHERE id = $1;
```

Soft deletion is the standard delete; it keeps identity and referential integrity. Ordinary reads exclude soft-deleted rows unless the capability defines `includeDeleted`.

### Preserve record history through database triggers

```sql
CREATE TRIGGER reading_history AFTER INSERT OR UPDATE OR DELETE ON mod_biometrics.reading
  FOR EACH ROW EXECUTE FUNCTION core.record_history();
-- history row: full snapshot, op, changed_at, principal, invocation_id, correlation_id
```

Mutable primary records get a history table filled by triggers in the same transaction as the change, recording time and responsible principal. History is append-only; changing current definitions (the measurement catalogue) never reinterprets history.

### Permanent erasure is an explicit operation

```ts
// Deferred in v1. When built: a separate, explicitly authorized operation covering
// primary rows, history rows, and every other copy. deleteReading is not an erasure.
```

Erasure is distinct from deletion and explicitly authorized. Apply retention and privacy rules to primary rows, history, and every other copy.

### Released migrations are immutable

```sh
# new change → new Drizzle Kit migration in the owning package
# never edit a released migration or push the schema directly
```

Every schema change is a version-controlled migration, reviewed before it runs. Never edit a released migration or sync the schema directly in a deployed database.

### Change a history-enabled table additively

```sql
ALTER TABLE mod_training.exercise ADD COLUMN cue text;  -- older snapshots read it as null
-- not: a rename, drop or type change without migrating snapshots
```

Snapshots keep the shape they were written in, and as-of reads rebuild rows from them (ADR 0013). A change to such a table is additive, its snapshot parser defaulting what older snapshots lack, or migrates the existing snapshots. Required for production data.

### Test persistence against the actual database engine

```ts
// Integration tests run on Testcontainers Postgres (same engine as dev), one cloned DB per test file.
```

Queries, constraints, triggers, transactions, and migrations are only proven against Postgres. An in-memory substitute proves nothing about them.

## Frontend

Applies to the SPA (React, React Router in data mode, TanStack Query).

### Do not put a side effect in the render path

```tsx
function QuickRecord() {
  const record = useRecordReadings();
  return <form onSubmit={(event) => record.mutate(formValues(event))}>{/* … */}</form>;
}
// not: calling a capability or writing localStorage while rendering
```

Rendering only determines output. Capability calls, writes, and state mutation belong in event handlers, effects, or TanStack Query mutations.

### Server state is not component state

```tsx
const readings = useQuery(listReadingsQuery({ measurement })); // not: copied into useState
```

Manage capability data and its lifecycle with TanStack Query. Never mirror query results into independent component state; an editable draft (a React Hook Form form) has a defined relationship to its source.

### Reusable components are independently demonstrable

```tsx
export const Empty: Story = { args: { points: [] } };
export const SinglePoint: Story = { args: { points: [onePoint] } };
```

Each reusable component has Storybook stories covering its meaningful states (default, empty, error). Stories use MSW and seed-builder fixtures, never real services or real user data.

### Accessibility is part of correctness

```tsx
<button type="button" aria-label={t("core.actions.dismiss")}>
  <X aria-hidden />
</button>
```

Use semantic elements, accessible names, keyboard navigation, visible focus, and correct interaction semantics. Colour is never the only signal: status always has text; an icon is optional. An accessible component library does not discharge the application's responsibility.

### A button or link label holds no computed values

```ts
"modules.biometrics.checkIns.start": "Start check-in", // the check-in's name is the heading above it
// not: "modules.biometrics.checkIns.startNamed": "Start {name}"
```

Names, counts and other computed values go in a heading or nearby text, never in a button or link label. A fixed label stays editable as one catalogue entry, later from a CMS, without breaking the code that fills it. An icon-only control's accessible name may name its target. A link whose text is the name of the item it opens, such as a row's version number, is that item's name, not a label; its disable comment for `wellkin/fixed-control-label`, the lint rule that enforces this, says so. How text reads follows `COPY_VOICE.md`.

### Client-side persistence must earn its place

```ts
// Dev only: the selected persona id, so the dev user-switcher survives a reload.
localStorage.setItem("wellkin.devUser", personaUserId);
```

Cookies, browser storage, and persistent caches each need a stated reason, with contents, scope, and lifetime limited to it. Keep user data out of browser storage by default.

### Isolate user-scoped state

```ts
function switchUser(userId: string) {
  queryClient.cancelQueries();
  queryClient.clear();
  setDevUser(userId);
  navigate("/");
}
```

When the active user changes, discard the previous user's cached data and stop in-flight queries from restoring it.
