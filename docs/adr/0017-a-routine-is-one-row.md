# A routine is stored as one row, its steps as a document

A routine is saved, copied and read as a whole, and its history has to give back the whole prescription. So a routine is one row: its ordered steps, with their sets, rounds, targets and notes, are a JSON document in it, checked by the server on every save. One save is one history snapshot, and an as-of read (ADR 0013) rebuilds the routine from that snapshot alone, as it does an exercise. Each step and set has a stable id that survives edits and reordering, so a later capability such as Workout Logging can refer to it.

The ids of the exercises a routine uses are also kept in an indexed column of the row, written from the document on save, so "which routines use this exercise" and "includes a retired exercise" don't search documents. A group of routines follows the same shape: one row, with its routines' ids in order.

## Considered Options

- **Tables for steps, sets and rounds**: the database would check every reference to an exercise. Rejected: each save would write history across several tables, an as-of read would have to join them at one time, and reordering would rewrite many rows. Nothing needs to query a single set on its own.

## Consequences

- The database doesn't check references inside the document. The server does on save: the exercise exists, the user may use it, and a system routine uses system exercises only. Exercises are retired, never deleted, by the app; one removed outside it leaves a step that is still readable (ADR 0015).
- A change to the document's shape follows ADR 0013's rule: it is additive, or it ships with a migration of the stored documents and their history snapshots.
- Querying deep history, such as one exercise's targets across every past revision, would read documents rather than rows. Nobody needs that today. Revisit this only for a real need, with measurements showing that Postgres can't serve it from the documents.
