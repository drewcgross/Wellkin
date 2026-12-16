-- Hand-written: the schema says Measurement, as the glossary does. Every rename keeps its
-- data; history rows already written keep their snapshots' old keys, such as `measure_id`.
-- Not generated: drizzle-kit generate would drop and recreate each renamed object, losing its data,
-- or stop to ask interactively whether each one was renamed.
-- Core's history trigger writes to `<table>_history`, so each history table is renamed with its table.
ALTER TABLE "mod_biometrics"."measure" RENAME TO "measurement";--> statement-breakpoint
ALTER TABLE "mod_biometrics"."measure_definition" RENAME TO "measurement_definition";--> statement-breakpoint
ALTER TABLE "mod_biometrics"."measure_history" RENAME TO "measurement_history";--> statement-breakpoint
ALTER TABLE "mod_biometrics"."measure_definition_history" RENAME TO "measurement_definition_history";--> statement-breakpoint
ALTER TABLE "mod_biometrics"."measurement_definition" RENAME COLUMN "measure_id" TO "measurement_id";--> statement-breakpoint
ALTER TABLE "mod_biometrics"."reading" RENAME COLUMN "measure_id" TO "measurement_id";--> statement-breakpoint
ALTER TABLE "mod_biometrics"."measurement" RENAME CONSTRAINT "measure_pkey" TO "measurement_pkey";--> statement-breakpoint
ALTER TABLE "mod_biometrics"."measurement" RENAME CONSTRAINT "measure_origin_check" TO "measurement_origin_check";--> statement-breakpoint
ALTER TABLE "mod_biometrics"."measurement" RENAME CONSTRAINT "measure_owner_id_core_user_id_fk" TO "measurement_owner_id_core_user_id_fk";--> statement-breakpoint
ALTER INDEX "mod_biometrics"."measure_owner_idx" RENAME TO "measurement_owner_idx";--> statement-breakpoint
ALTER TABLE "mod_biometrics"."measurement_definition" RENAME CONSTRAINT "measure_definition_pkey" TO "measurement_definition_pkey";--> statement-breakpoint
ALTER TABLE "mod_biometrics"."measurement_definition" RENAME CONSTRAINT "measure_definition_id_measure_unique" TO "measurement_definition_id_measurement_unique";--> statement-breakpoint
ALTER TABLE "mod_biometrics"."measurement_definition" RENAME CONSTRAINT "measure_definition_value_type_check" TO "measurement_definition_value_type_check";--> statement-breakpoint
ALTER TABLE "mod_biometrics"."measurement_definition" RENAME CONSTRAINT "measure_definition_measure_id_measure_id_fk" TO "measurement_definition_measurement_id_measurement_id_fk";--> statement-breakpoint
ALTER INDEX "mod_biometrics"."measure_definition_current_idx" RENAME TO "measurement_definition_current_idx";--> statement-breakpoint
ALTER INDEX "mod_biometrics"."reading_user_measure_idx" RENAME TO "reading_user_measurement_idx";--> statement-breakpoint
-- The history tables' names, as `core.enable_history` would have given them.
ALTER TABLE "mod_biometrics"."measurement_history" RENAME CONSTRAINT "measure_history_pkey" TO "measurement_history_pkey";--> statement-breakpoint
ALTER TABLE "mod_biometrics"."measurement_history" RENAME CONSTRAINT "measure_history_op_check" TO "measurement_history_op_check";--> statement-breakpoint
ALTER INDEX "mod_biometrics"."measure_history_entity_idx" RENAME TO "measurement_history_entity_idx";--> statement-breakpoint
ALTER SEQUENCE "mod_biometrics"."measure_history_history_id_seq" RENAME TO "measurement_history_history_id_seq";--> statement-breakpoint
ALTER TABLE "mod_biometrics"."measurement_definition_history" RENAME CONSTRAINT "measure_definition_history_pkey" TO "measurement_definition_history_pkey";--> statement-breakpoint
ALTER TABLE "mod_biometrics"."measurement_definition_history" RENAME CONSTRAINT "measure_definition_history_op_check" TO "measurement_definition_history_op_check";--> statement-breakpoint
ALTER INDEX "mod_biometrics"."measure_definition_history_entity_idx" RENAME TO "measurement_definition_history_entity_idx";--> statement-breakpoint
ALTER SEQUENCE "mod_biometrics"."measure_definition_history_history_id_seq" RENAME TO "measurement_definition_history_history_id_seq";--> statement-breakpoint
-- Postgres 18 names each NOT NULL constraint `<table>_<column>_not_null` when it is created, and a
-- rename leaves those names behind; they are renamed to what a fresh table would get.
DO $$
DECLARE
	stale record;
BEGIN
	FOR stale IN
		SELECT c.relname AS table_name, con.conname AS name
		FROM pg_constraint con
		JOIN pg_class c ON c.oid = con.conrelid
		JOIN pg_namespace n ON n.oid = c.relnamespace
		WHERE n.nspname = 'mod_biometrics' AND con.contype = 'n' AND con.conname ~ 'measure(?!ment)'
	LOOP
		EXECUTE format(
			'ALTER TABLE %I.%I RENAME CONSTRAINT %I TO %I',
			'mod_biometrics', stale.table_name, stale.name,
			regexp_replace(stale.name, 'measure(?!ment)', 'measurement', 'g')
		);
	END LOOP;
END
$$;
