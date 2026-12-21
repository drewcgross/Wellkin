# Definitions keep historical meaning through as-of reads of history

Training records and prescriptions must keep the meaning their definitions had at the time they were made, even after an exercise is edited, retired or deleted. Wellkin already writes a full snapshot of every change to a history-enabled table, with the time it happened. So a definition is retrieved as of a point in time: a reference is the definition's stable id plus a time, and the read returns the latest history snapshot at or before that time. The read is a generic helper in the core framework, not Training-specific. The caller decides which time applies, for example when a plan was adopted or when a workout was performed. The as-of read only returns the data.

A retired definition is still returned, marked retired. A definition that is soft-deleted now, including when a system owner sets `deleted_at` directly in the database after a data disclosure, comes back as removed from every read, as-of reads included. History snapshots are never returned for it, so as-of can't leak what the deletion hid. Purging history stays the separate permanent-erasure operation.

## Considered Options

- **Definition rows, as in Biometrics** (a new `measurement_definition` row for each meaning change, with readings pointing at its id): rejected for Training. Every edit would need a decision about whether it creates a version, and TF-4 asks for no extra versioning machinery without a demonstrated need. Biometrics keeps its approach.

## Consequences

- Old history snapshots keep the row shape they were written in. A change to a history-enabled table must therefore stay readable by as-of reads: it is additive, or it ships with a migration of the existing snapshots (a coding standard, added with the first as-of work).
- Core gains an as-of read helper and an `(entity_id, changed_at)` index on history tables that use it.
- Performance aids such as materialized query tables or maximum retrieval windows are considered only once a need is measured.
- Wellkin now has two ways to keep historical meaning: Biometrics' definition rows and as-of reads of history.
