-- Hand-written: as-of reads of history (ADR 0013). A module whose table's history is read as of a
-- time calls `SELECT core.index_history_by_time('mod_<id>', '<table>')` in a migration, after
-- `core.enable_history`, so `snapshotAsOf` finds the latest snapshot at or before a time by index.
CREATE FUNCTION core.index_history_by_time(schema_name text, table_name text) RETURNS void LANGUAGE plpgsql AS $$
DECLARE
	history text := table_name || '_history';
BEGIN
	EXECUTE format('CREATE INDEX %I ON %I.%I (entity_id, changed_at)', history || '_as_of_idx', schema_name, history);
END
$$;
