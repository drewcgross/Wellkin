# Coding standards: core

Every repo gets these sections. Examples are pseudocode: rewrite each in the repo's language. Inject the clock is an opinionated default: the user may drop it at the audit.

## General engineering

### Keep files under 5,000 tokens

```
check-file-tokens.sh src/billing.ext   # fails above 5,000 tokens (bytes / 4)
```

Split along cohesive responsibilities, never arbitrarily to dodge the limit. The pre-commit hook enforces it, because an agent reads and edits a small file in one go.

### A comment explains why

```
// Retries are capped at 3: the provider bans clients past 5 per minute.
```

Name and extract until a comment is unnecessary. Comments carry constraints, decisions, or behaviour the code cannot express; document public contracts, preconditions, units, and side effects. Comments that restate the code go stale.

### Introduce abstractions deliberately

```
refund(order)            // one module owns refunds
// not: GenericProcessor<RefundStrategy>
```

An abstraction must encapsulate a meaningful responsibility, enforce a boundary, or address demonstrated or foreseeable complexity. Look for an existing capability first. Extract shared behaviour by responsibility, not superficial similarity.

### Dependencies must earn their place

```
pad(text, 4)   // the standard library does this; no package for it
```

Weigh functional value against maintenance cost and security exposure. Use the existing stack for what it already provides.

## Architectural boundaries

### A consumer does not access a module's internals

```
orders.place(cart)          // through the public interface
// not: orders/internal/db.insert(...)
```

Duplicating a module's behaviour from outside bypasses its invariants and its tests. Entry layers never reach a module's persistence directly. Enforce the boundary mechanically.

### Separate implementation from its consumers

```
handler(request):
  input = parse(request)
  result = orders.place(input)
  return toResponse(result)
```

Entry layers (HTTP handlers, CLI commands, message consumers) translate inputs into operations and results into outputs. Business logic never depends on transport or presentation. Share contracts and validation schemas, not persistence models.

### Define authoritative values once

```
Status = { ACTIVE: "active", CLOSED: "closed" }
if account.status == Status.CLOSED
```

Enumerations, constants, reference data, and contracts each have one authoritative definition. Behaviour keys on stable identifiers, not display values.

### Do not manually modify generated artifacts

```
edit schema.def  →  run generate   // not: edit generated/schema.ext
```

Change the source definition and regenerate. Artifacts generated as editable starting points (an unreleased migration) are not generated outputs.

## Error handling and validation

### Fail through the language's error channel

```
if not course: fail NotFound("course")     // throw, raise, return err
// not: return { ok: false, error: "..." } as a success value
```

An operation that cannot continue fails through the language's idiomatic error channel with a typed error. An error-shaped success value is a second path every caller can forget. Translate errors into responses at the entry layer. Outcomes the contract defines are not failures.

### Parse untrusted input with a schema at the boundary

```
input = schema.parse(request.body)   // typed from here on
```

Parse with the stack's schema library once per trust boundary, then trust the typed value. Coerce through the schema, covering missing, empty, malformed, and out-of-range values. Client-side validation does not replace server-side validation.

### Enforce invariants at the appropriate layer

```
boundary: schema (shape)  →  module: "balance >= 0"  →  database: UNIQUE(email)
```

Structural validation sits at trust boundaries, business invariants in their owning module, persistence invariants in database constraints. One layer's check does not discharge another's.

### External operations have defined failure behaviour

```
call(provider, timeout = 5s, cancel = token)
retry only if idempotent(request)
```

Every external call has a time bound, cancellation, and error handling. Retry only when repeating is safe or duplicates are prevented.

## Data semantics

### Units are part of the data contract

```
price_cents: int      duration_ms: int
```

Quantities carry unambiguous units. Pick a canonical representation and convert at defined boundaries; display preferences never change meaning.

### Unknown is not zero

```
weight: number | unknown     // unknown ≠ 0
```

Missing, unknown, unrecorded, and zero mean different things. Never substitute one for another to simplify code.

### Time has explicit semantics

```
created_at: Instant    due_on: Date    timeout: Duration    zone: "Europe/Paris"
```

Distinguish instants, calendar dates, durations, and recurring schedules, and keep the timezone needed to interpret them. A calendar day is not always 24 hours.

### Inject the clock (default)

```
isExpired(token, now)       // not: isExpired(token) reading the system clock
```

Behaviour that depends on the current time receives the time or a clock. Incidental timestamps, such as log lines, are exempt.

### Derive, do not store

```
total = sum(line.amount for line in order.lines)
```

Derive values from authoritative data. Persist a derived value only for an explicit requirement, with defined consistency or snapshot semantics.

## Testing and verification

### Arrange tests through the module under test

```
account = accounts.open(owner)       // public operation
accounts.deposit(account, 100)
```

Arrange and assert through public operations. When state must be built directly, use module-owned fixtures or builders. Never widen a production interface just for tests.

### A defect fix preserves the knowledge gained

```
test "refund of a partially used licence keeps progress"   // fails before the fix
```

Reproduce the failure in a regression test, then fix it, so the bug cannot quietly return.

### Assertions must distinguish correct from incorrect behaviour

```
assert total == 1250        // not: assert total is not null
```

Verify meaningful outcomes, not that code ran. Mutation testing measures whether assertions bite; neither coverage nor mutation score alone proves correctness.

### Do not weaken verification to make a change pass

```
check fails  →  investigate the cause   // not: skip the test, lower the threshold
```

Disabling tests, weakening assertions, suppressing rules, or lowering thresholds needs its own justification, separate from the change it would unblock.
