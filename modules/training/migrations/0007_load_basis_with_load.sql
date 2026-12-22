-- An exercise has a load basis exactly when it records load (#284), as it has a distance scale
-- exactly when it records distance.
ALTER TABLE "mod_training"."exercise" DROP CONSTRAINT "exercise_load_basis_check";--> statement-breakpoint
ALTER TABLE "mod_training"."exercise" ALTER COLUMN "load_basis" DROP NOT NULL;--> statement-breakpoint
-- Hand-written data migration: exercises without load, system ones included (the baseline import
-- only inserts), lose the total they were given by default. Attributed in history to this migration.
SELECT
	set_config('wellkin.principal_kind', 'system', true),
	set_config('wellkin.principal_id', 'migration:mod_training/0007_load_basis_with_load', true),
	set_config('wellkin.invocation_id', gen_random_uuid()::text, true),
	set_config('wellkin.correlation_id', gen_random_uuid()::text, true),
	set_config('wellkin.now', now()::text, true);--> statement-breakpoint
UPDATE "mod_training"."exercise"
	SET "load_basis" = NULL, "version" = "version" + 1, "updated_at" = now()
	WHERE NOT ('load' = ANY("performance_fields"));--> statement-breakpoint
SELECT
	set_config('wellkin.principal_kind', '', true),
	set_config('wellkin.principal_id', '', true),
	set_config('wellkin.invocation_id', '', true),
	set_config('wellkin.correlation_id', '', true),
	set_config('wellkin.now', '', true);--> statement-breakpoint
ALTER TABLE "mod_training"."exercise" ADD CONSTRAINT "exercise_load_basis_check" CHECK (("mod_training"."exercise"."load_basis" IS NOT NULL) = ('load' = ANY("mod_training"."exercise"."performance_fields"))
        AND ("mod_training"."exercise"."load_basis" IS NULL OR "mod_training"."exercise"."load_basis" IN ('total', 'per_implement')));
