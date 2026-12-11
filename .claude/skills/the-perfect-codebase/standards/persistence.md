# Coding standards: persistence

Include when the repo owns a database. Examples are pseudocode: rewrite each in the repo's language. The soft-delete, history, and erasure rules are opinionated defaults: the user may drop each at the audit.

### Wrap related writes in an ACID-compliant transaction

```
transaction:
  orders.insert(order)
  stock.decrement(order.items)
```

Writes that succeed or fail together share one transaction, bounded by the operation that needs atomicity. Use an isolation level and concurrency controls strong enough for its invariants.

### Do not perform avoidable queries in a loop

```
users = db.users.whereIn(id, ids)    // not: for id in ids: db.users.get(id)
```

Use joins, set-based queries, or bounded batches. Per-item queries in a loop need a stated reason.

### Limit retrieval from growing datasets

```
db.events.where(after = cursor).limit(100)
```

Bound every read of a dataset that grows: pagination, batches, aggregation, streaming, or range queries. An unbounded read needs a stated reason.

### Soft-delete database records (default)

```
UPDATE projects SET deleted_at = now() WHERE id = ?
```

Soft deletion is the standard delete; it keeps identity and referential integrity. Ordinary reads exclude soft-deleted rows unless the operation needs them.

### Preserve record history through database triggers (default)

```
TRIGGER projects_history BEFORE UPDATE OR DELETE ON projects
  INSERT INTO projects_history SELECT OLD.*, now(), current_principal
```

Mutable primary records get a history table filled by triggers in the same transaction as the change, recording time and responsible principal. History is append-only; changing current definitions never reinterprets history.

### Permanent erasure is an explicit operation (default)

```
erasure.run(subject, authorizedBy = admin)   // separate from delete
```

Erasure is distinct from deletion and explicitly authorized. Apply retention and privacy rules to primary rows, history, and every other copy. A soft delete is not an erasure.

### Released migrations are immutable

```
migrations/0042_add_due_date   // new change → new migration
```

Every schema change is a version-controlled migration, reviewed before it runs. Never edit a released migration or sync the schema directly in production.

### Test persistence against the actual database engine

```
test database = same engine and version as production
```

Queries, constraints, transactions, and migrations are only proven against the production engine. An in-memory substitute proves nothing about them.
