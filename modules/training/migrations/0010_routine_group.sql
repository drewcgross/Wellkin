CREATE TABLE "mod_training"."routine_group" (
	"id" uuid PRIMARY KEY NOT NULL,
	"owner_id" uuid,
	"name" text NOT NULL,
	"level" text,
	"description" text,
	"routine_ids" uuid[] NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"retired_at" timestamp with time zone,
	CONSTRAINT "routine_group_level_check" CHECK ("mod_training"."routine_group"."level" IS NULL OR "mod_training"."routine_group"."level" IN ('beginner', 'intermediate', 'advanced')),
	CONSTRAINT "routine_group_routine_ids_check" CHECK (cardinality("mod_training"."routine_group"."routine_ids") > 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX "routine_group_system_name_idx" ON "mod_training"."routine_group" USING btree (lower("name")) WHERE "mod_training"."routine_group"."owner_id" IS NULL;--> statement-breakpoint
-- Hand-written: a FK to core's user for integrity only (spec #21), and core's history pattern.
ALTER TABLE "mod_training"."routine_group" ADD CONSTRAINT "routine_group_owner_id_core_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "core"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
SELECT core.enable_history('mod_training', 'routine_group');--> statement-breakpoint
SELECT core.index_history_by_time('mod_training', 'routine_group');
