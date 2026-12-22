# Coding standards: Persistence

Applies because Wellkin owns a Postgres database. Each module owns its `mod_<id>` schema.

## Wrap related writes in an ACID-compliant transaction

```ts
// The dispatcher opens one transaction per command; the handler writes inside it.
await db.transaction(async (tx) => {
  await setPrincipalAndTracing(tx, ctx);
  await tx.insert(reading).values(row);
});
```

Writes that succeed or fail together share one transaction. One command is one transaction. Use an isolation level and concurrency controls (`expectedVersion`) strong enough for its invariants.

## Do not perform avoidable queries in a loop

```ts
const latest = await tx.select().from(reading).where(inArray(reading.measurementId, measurementIds));
// not: for (const id of measurementIds) await tx.select()…
```

Use joins, set-based queries, or bounded batches. Per-item queries in a loop need a stated reason.

## Limit retrieval from growing datasets

```ts
const page = await listReadings({ measurement: "weight", cursor, limit: 50 }); // { items, nextCursor }
```

Bound every read of a dataset that grows: cursor lists with a core-capped `limit`, or capped range queries (`metricValues`). An unbounded read needs a stated reason.

## Soft-delete database records

```sql
UPDATE mod_biometrics.reading SET deleted_at = now(), version = version + 1 WHERE id = $1;
```

Soft deletion is the standard delete; it keeps identity and referential integrity. Ordinary reads exclude soft-deleted rows unless the capability defines `includeDeleted`. Reference images are an exception: hard-deleted, without history. Favourites and personal-tag links are hard-deleted, but keep history (ADR 0014).

## Preserve record history through database triggers

```sql
CREATE TRIGGER reading_history AFTER INSERT OR UPDATE OR DELETE ON mod_biometrics.reading
  FOR EACH ROW EXECUTE FUNCTION core.record_history();
-- history row: full snapshot, op, changed_at, principal, invocation_id, correlation_id
```

Mutable primary records get a history table filled by triggers in the same transaction as the change, recording time and responsible principal. History is append-only; changing current definitions (the measurement catalogue) never reinterprets history.

## Permanent erasure is an explicit operation

```ts
// Deferred in v1. When built: a separate, explicitly authorized operation covering
// primary rows, history rows, and every other copy. deleteReading is not an erasure.
```

Erasure is distinct from deletion and explicitly authorized. Apply retention and privacy rules to primary rows, history, and every other copy.

## Released migrations are immutable

```sh
# new change → new Drizzle Kit migration in the owning package
# never edit a released migration or push the schema directly
```

Every schema change is a version-controlled migration, reviewed before it runs. Never edit a released migration or sync the schema directly in a deployed database.

## Change a history-enabled table additively

```sql
ALTER TABLE mod_training.exercise ADD COLUMN cue text;  -- older snapshots read it as null
-- not: a rename, drop or type change without migrating snapshots
```

Snapshots keep the shape they were written in, and as-of reads rebuild rows from them (ADR 0013). A change to such a table is additive, its snapshot parser defaulting what older snapshots lack, or migrates the existing snapshots. Required for production data.

## Test persistence against the actual database engine

```ts
// Integration tests run on Testcontainers Postgres (same engine as dev), one cloned DB per test file.
```

Queries, constraints, triggers, transactions, and migrations are only proven against Postgres. An in-memory substitute proves nothing about them.
