CREATE TABLE "mod_training"."routine" (
	"id" uuid PRIMARY KEY NOT NULL,
	"owner_id" uuid,
	"name" text NOT NULL,
	"description" text,
	"level" text,
	"note" text,
	"steps" jsonb NOT NULL,
	"exercise_ids" uuid[] NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"retired_at" timestamp with time zone,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "routine_level_check" CHECK ("mod_training"."routine"."level" IS NULL OR "mod_training"."routine"."level" IN ('beginner', 'intermediate', 'advanced')),
	CONSTRAINT "routine_steps_check" CHECK (jsonb_typeof("mod_training"."routine"."steps") = 'array')
);
--> statement-breakpoint
CREATE INDEX "routine_owner_idx" ON "mod_training"."routine" USING btree ("owner_id") WHERE "mod_training"."routine"."owner_id" IS NOT NULL;--> statement-breakpoint
CREATE INDEX "routine_exercise_ids_idx" ON "mod_training"."routine" USING gin ("exercise_ids");--> statement-breakpoint
-- Hand-written: a FK to core's user for integrity only (spec #21), outside Drizzle's schema.
ALTER TABLE "mod_training"."routine" ADD CONSTRAINT "routine_owner_id_core_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "core"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
-- Hand-written: core's principal + history pattern, and its index for reads as of a time (ADR 0013).
SELECT core.enable_history('mod_training', 'routine');--> statement-breakpoint
SELECT core.index_history_by_time('mod_training', 'routine');
