-- Core's principal + history pattern (spec #21 "Core framework responsibilities"). A module calls
-- `SELECT core.enable_history('mod_<id>', '<table>')` in a migration; from then on every insert,
-- update and delete of that table appends a full snapshot to `<table>_history`, stamped with the
-- time and the principal, invocation and correlation ids the dispatcher set in the transaction.
-- The table's primary key must be a uuid column named `id`.

-- Appends one history row for the changed row. Fails the change when no principal is set: every
-- change is attributed, so writes go through a capability.
CREATE FUNCTION core.record_history() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
	snapshot jsonb := to_jsonb(CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END);
	principal_kind text := nullif(current_setting('wellkin.principal_kind', true), '');
BEGIN
	IF principal_kind IS NULL THEN
		RAISE EXCEPTION 'Change to %.% has no principal: write through a capability', TG_TABLE_SCHEMA, TG_TABLE_NAME;
	END IF;
	EXECUTE format(
		'INSERT INTO %I.%I (entity_id, op, snapshot, changed_at, principal_kind, principal_id, invocation_id, correlation_id) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)',
		TG_TABLE_SCHEMA, TG_TABLE_NAME || '_history'
	) USING
		(snapshot ->> 'id')::uuid,
		lower(TG_OP),
		snapshot,
		nullif(current_setting('wellkin.now', true), '')::timestamptz,
		principal_kind,
		nullif(current_setting('wellkin.principal_id', true), ''),
		nullif(current_setting('wellkin.invocation_id', true), ''),
		nullif(current_setting('wellkin.correlation_id', true), '');
	RETURN NULL;
END
$$;
--> statement-breakpoint
-- History is append-only.
CREATE FUNCTION core.forbid_history_change() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
	RAISE EXCEPTION 'History table %.% is append-only', TG_TABLE_SCHEMA, TG_TABLE_NAME;
END
$$;
--> statement-breakpoint
-- Creates `<table>_history` beside `<table>` and the triggers that fill and protect it.
CREATE FUNCTION core.enable_history(schema_name text, table_name text) RETURNS void LANGUAGE plpgsql AS $$
DECLARE
	history text := table_name || '_history';
BEGIN
	EXECUTE format(
		'CREATE TABLE %I.%I (
			history_id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
			entity_id uuid NOT NULL,
			op text NOT NULL CHECK (op IN (''insert'', ''update'', ''delete'')),
			snapshot jsonb NOT NULL,
			changed_at timestamptz NOT NULL,
			principal_kind text NOT NULL,
			principal_id text NOT NULL,
			invocation_id text NOT NULL,
			correlation_id text NOT NULL
		)',
		schema_name, history
	);
	EXECUTE format('CREATE INDEX %I ON %I.%I (entity_id, history_id)', history || '_entity_idx', schema_name, history);
	EXECUTE format(
		'CREATE TRIGGER record_history AFTER INSERT OR UPDATE OR DELETE ON %I.%I FOR EACH ROW EXECUTE FUNCTION core.record_history()',
		schema_name, table_name
	);
	EXECUTE format(
		'CREATE TRIGGER append_only BEFORE UPDATE OR DELETE ON %I.%I FOR EACH ROW EXECUTE FUNCTION core.forbid_history_change()',
		schema_name, history
	);
	EXECUTE format(
		'CREATE TRIGGER append_only_truncate BEFORE TRUNCATE ON %I.%I FOR EACH STATEMENT EXECUTE FUNCTION core.forbid_history_change()',
		schema_name, history
	);
END
$$;
