# As-of adoption of exercises into routines

Research for issue #292 (map #230, Training module v1.0), feeding #294 (prescription-relevant exercise changes) and `docs/requirements/training-module/ROUTINE_REQUIREMENTS.md` R-9. Facts and options only; no decision. Read against `main` at `a8b6fe0a` on 2026-12-23.

Confidence key: **[P]** read from source or measured. **[?]** inference.

## 1. Sources

| Source | What it holds |
|---|---|
| `docs/adr/0013-definitions-keep-historical-meaning-through-as-of-reads.md` | The decision: a reference is id + time; read the latest snapshot at or before it |
| `packages/core/migrations/0001_history.sql` | `core.record_history()` trigger, `core.enable_history()`, append-only triggers |
| `packages/core/migrations/0005_history_as_of.sql` | `core.index_history_by_time()`: `(entity_id, changed_at)` index |
| `packages/core/src/db/history-as-of.ts` | `snapshotAsOf(db, table, entityId, at)` |
| `packages/core/src/capability/tracing.ts`, `dispatcher.ts` | Where `changed_at` comes from |
| `modules/training/src/server/get-exercise-as-of.ts` | `getExerciseAsOf` capability and the snapshot parser (#269) |
| `modules/training/src/server/exercise-reads.ts` | `findVisibleExercise`, `vocabulariesOf`, `describeExercise` |
| `modules/training/migrations/0000_exercise_library.sql`, `0004_exercise_as_of.sql`, `0007_load_basis_with_load.sql` | Exercise table, history enablement, the one data migration so far |
| `modules/training/src/server/exercise-writes.ts`, `retire-exercise.ts`, `system-exercises.ts`, `sync-vocabularies.ts` | Every write path to an exercise and the code vocabularies |
| `docs/coding-standards/persistence.md` ("Change a history-enabled table additively") | Snapshot-compatibility rule |
| `modules/training/src/server/exercise-as-of.int.test.ts` | What #269 proves |

## 2. How the machinery works [P]

- Every insert, update and delete of `mod_training.exercise` appends a full `to_jsonb` snapshot of the row to `mod_training.exercise_history` with `op`, `changed_at`, principal, invocation and correlation ids, in the same transaction (`0001_history.sql`). History is append-only: `BEFORE UPDATE OR DELETE` and `BEFORE TRUNCATE` triggers raise.
- `changed_at` is not the database's `now()`. It is `wellkin.now`, which the dispatcher sets once per capability transaction from the injected clock (`setTracing(tx, tracing, deps.clock.now())`, `dispatcher.ts:148`). So it is the JS `Date` at transaction start, millisecond precision, identical for every change in that transaction. Seeds do the same (`seed-run.ts:31`); migration 0007 used `now()::text`.
- `snapshotAsOf` takes **one** `(entityId, at)` pair and runs `SELECT op, snapshot ... WHERE entity_id = $1 AND changed_at <= $2 ORDER BY changed_at DESC, history_id DESC LIMIT 1`. It returns null when nothing exists yet or the latest op is `delete`. There is no batch form.
- `getExerciseAsOf` (user-scoped query capability, input `{ id, at }`) does, in order: `findVisibleExercise` on the **current** row (not deleted now, system or the caller's own, else `not_found`); `snapshotAsOf`; Zod parse of the snake_case snapshot into an `ExerciseRow`; `describeExercise`, which fetches activity category, family and equipment items from their **current** tables.
- Every application write to an exercise bumps `version` with an optimistic check: edit (`replaceDefinition`), retire/restore (private and system). Migration 0007 also bumped `version`. So `version` in a snapshot is a per-exercise revision counter, but it counts non-meaning changes (retire, restore, data migrations) too.
- Transactions run at Postgres' default READ COMMITTED (no isolation level set in `packages/core/src`).

## 3. What an as-of read rebuilds

| Part | Rebuilt as of the time? | Notes |
|---|---|---|
| Name, alternate names, description, instructions | Yes | Columns of the row |
| Performance fields (ids) | Yes | `performance_fields text[]` |
| Performance field meaning (value type, canonical unit) | Not historised, but immutable | `performance_field` table has no history; `syncVocabularies` refuses to change a stored field's type or unit and never deletes rows, so an id keeps its meaning |
| Laterality | Yes | Enum column |
| Load basis | Yes, normalised | Parser nulls it when the snapshot lacks `load` (pre-#284 snapshots hold `total` on no-load exercises) |
| Distance scale | Yes | |
| Equipment requirement kind and needs (equipment ids, AND-of-OR groups) | Yes, ids only | Item **names and retired marks are current**, not as of the time |
| Family, activity category | Id yes; name and retired mark current | Tables have history, but no as-of index and the read doesn't use it |
| Primary/secondary muscle groups | Yes (text ids) | `muscle_group` has no history; rows never deleted, `retired` follows code |
| Retired at | Yes | A routine adopting a then-retired exercise reads it retired |
| Owner, catalogue key, version, created/updated | Yes | |
| Images | No | `exercise_image` has no history and is hard-deleted (ADR 0014) |
| Reference links, personal tags, favourites, user's available equipment | Not by this read | Separate tables; some have history but no as-of read |

Test coverage (#269): definition across edits, a field-set change, retire and restore; retired then; before creation; another user's private exercise; system exercise with current equipment name; deleted outside the app at every time.

## 4. Cost

### Measured on the dev database [P]

Method: Node script with `pg` 8.23.1, one connection, one `BEGIN READ ONLY ... ROLLBACK` transaction against `localhost:5432/wellkin` (Postgres 18.1), no writes. 141 exercises, 141 history rows (140 baseline-import inserts, 1 dev-seed insert; one snapshot per exercise, no edits). Occurrences reuse ~80% distinct exercises with adoption times spread one second apart. Each shape ran 60 times; the first 10 discarded; median shown.

- *Per reference*: what `getExerciseAsOf`'s handler issues for each occurrence, sequentially: visible-row check, `snapshotAsOf`, then activity, family and equipment lookups (up to 5 round trips per occurrence). This excludes the capability dispatcher's own per-call transaction and admission, which a capability call per occurrence would add on top.
- *Batch*: 5 statements per routine: visible rows `WHERE id = ANY($1)`; one `unnest($ids, $ats) WITH ORDINALITY ... LEFT JOIN LATERAL (<snapshotAsOf query>)`; the 3 vocabulary lookups over the union of ids.

| Occurrences | Per reference (queries / ms) | Batch (queries / ms) |
|---|---|---|
| 1 | up to 5 / 1.32 | 5 / 2.22 |
| 10 | up to 50 / 16.8 | 5 / 2.51 |
| 30 | up to 150 / 49.1 | 5 / 2.76 |

`EXPLAIN (ANALYZE, BUFFERS)` of the batched lateral query for 30 pairs: nested loop over the `unnest`, each side an `Index Scan Backward using exercise_history_as_of_idx` with `Index Cond: entity_id = r.id AND changed_at <= r.at`, an incremental sort for the `history_id` tie-break, 60 shared buffer hits, 0.131 ms execution.

Reading: cost is round trips, not the database. Per reference grows linearly (~1.6 ms per occurrence locally, more over a network or through the dispatcher); the batch stays flat. The existing index serves a batch of distinct `(id, time)` pairs unchanged; no schema change is needed for it, only a batch helper (core `snapshotAsOf` takes one pair today) and a batch counterpart of `getExerciseAsOf` (`vocabulariesOf` already accepts many rows).

### Not measured

- Deep history. The dev data has one snapshot per exercise. The plan is a backward index scan with `LIMIT 1` per pair, so depth should add index height only, plus the tie-break sort over rows sharing one `changed_at` [?]. Measuring it needs writes (an integration test via `createTestContext`); not done.

## 5. Gaps

1. **Adoption time vs what the user saw** [P, consequence ?]. `changed_at` is the clock at transaction **start**, and commits can land in a different order. Under READ COMMITTED, an exercise edit stamped T1 that commits after a routine save stamped T2 > T1 has read the old row is still returned by an as-of read at T2. Likewise, a user who picked an exercise in the editor and saved minutes later adopts whatever is current at save time, not what was shown. An adoption timestamp alone cannot detect either; an optimistic version check at save can.
2. **Ties.** Changes in one transaction share `changed_at`; `history_id DESC` picks the last. An exercise created or edited in the same transaction as the routine save, adopted at that transaction's `now`, is included (`<=`).
3. **Vocabulary names are current.** A renamed family or equipment item shows its new name in an old adoption; retired items still resolve (flagged retired, "vocabulary items are retired, never deleted"). If a prescription's meaning depends on an equipment item's name at adoption, history of `equipment`/`family` exists but has no as-of index or read.
4. **Deletes.** The application never deletes exercises ("Exercises are never deleted"). A `deleted_at` set directly in the database makes `getExerciseAsOf` return `not_found` at **every** time (ADR 0013, by design), so an occurrence becomes unresolvable and the routine needs a presentation for it. A hard delete yields a `delete` snapshot and null. Permanent erasure (deferred) would purge history; any reference that depends on history (timestamp or revision marker) then has nothing to read.
5. **Visibility is decided now, user-scoped.** `getExerciseAsOf` is a user capability; a global (administrator) read of system routines' occurrences, for R-9's dependency review, has no as-of counterpart yet.
6. **Migrations and snapshots.** Additive changes need the parser to default missing keys (standard). Migration 0007 shows the other pattern: a data fix is written as a new history `update` attributed to the migration, with a `version` bump, while older snapshots keep the old values and the parser normalises them. Consequences: (a) an as-of read just before a migration and one just after can differ for reasons that are not edits; (b) the parser uses strict enums, so removing or renaming an enum value would make old snapshots fail to parse; (c) migrating existing snapshots, which ADR 0013 offers as the alternative to additive change, means updating an append-only table whose triggers raise on UPDATE, so such a migration would have to bypass them. No such migration exists yet.
7. **Before the first snapshot.** A time earlier than the exercise's insert returns null (e.g. baseline imports are stamped at import time).
8. **Precision.** The clock is milliseconds; `timestamptz` holds microseconds. A stored adoption time from the same clock compares exactly; one from the database's `now()` would not be aligned with `changed_at`.
9. **Not in the row.** Images, reference links, tags: nothing found that a prescription needs from these. Performance-field units are safe (immutable ids).

## 6. What an occurrence could carry (options, no decision)

| Option | Recovery read | Pros | Cons |
|---|---|---|---|
| **A. Adoption timestamp** per occurrence (ADR 0013's model) | `changed_at <= at` via existing index; batchable as measured | Matches ADR 0013 and #269's capability as built; no history-internal pointer; per-occurrence times let new additions adopt current while old ones stay | Gap 1: can silently adopt an edit made between viewing and saving, or a concurrently committing edit; migration revisions (gap 6a) fall either side of it |
| **B. Revision marker: exercise `version`** per occurrence | Snapshot of `(entity_id, snapshot->>'version')`; not indexed today (entity index is `(entity_id, history_id)`, small per exercise); or an expression index | Exact revision the user saw; doubles as the optimistic check at save (the editor already has `version`); immune to clock and commit order | `version` also bumps on retire, restore and data migrations, so "changed since adoption" ≠ "meaning changed"; new read path in core; relies on every write bumping `version` (true for all current writers, not enforced by the trigger) |
| **B'. Revision marker: `history_id`** | Primary-key lookup | Exact snapshot, fastest | Couples Training data to core history internals; identity order is not commit order; meaningless after erasure; no existing reader |
| **C. Both A and B** (time for reading, version as the check at save) | As A | Reads stay on ADR 0013's index; save rejects or flags a stale pick | Two fields; still needs a rule for which wins if they disagree |
| **D. Nothing more**: use the routine revision's own time | As A with one time per routine | No extra column | R-9 needs occurrences in one routine adopted at different times (new additions current, existing stable), so a single routine time fails unless every save re-adopts all |
| *Outside the brief:* copy prescription-relevant fields onto the occurrence | None | No history dependency, survives erasure | Duplicates the definition; ADR 0013 chose as-of reads over versioned copies (TF-4) |

Whatever is chosen, an occurrence's "meaning at adoption" vs "meaning now" diff (R-9's review) is two reads: as-of and current; both batch the same way.
