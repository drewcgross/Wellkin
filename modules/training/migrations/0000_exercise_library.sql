CREATE SCHEMA "mod_training";
--> statement-breakpoint
CREATE TABLE "mod_training"."activity_category" (
	"id" uuid PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"catalogue_key" text,
	"position" integer NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"retired_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "mod_training"."equipment" (
	"id" uuid PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"catalogue_key" text,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"retired_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "mod_training"."exercise" (
	"id" uuid PRIMARY KEY NOT NULL,
	"owner_id" uuid,
	"name" text NOT NULL,
	"alternate_names" text[] NOT NULL,
	"description" text,
	"instructions" text[] NOT NULL,
	"activity_category_id" uuid,
	"family_id" uuid,
	"primary_muscle_groups" text[] NOT NULL,
	"secondary_muscle_groups" text[] NOT NULL,
	"equipment_requirement" text NOT NULL,
	"equipment_needs" jsonb,
	"performance_fields" text[] NOT NULL,
	"laterality" text NOT NULL,
	"load_basis" text NOT NULL,
	"distance_scale" text,
	"catalogue_key" text,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"retired_at" timestamp with time zone,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "exercise_laterality_check" CHECK ("mod_training"."exercise"."laterality" IN ('bilateral', 'unilateral', 'alternating')),
	CONSTRAINT "exercise_load_basis_check" CHECK ("mod_training"."exercise"."load_basis" IN ('total', 'per_implement')),
	CONSTRAINT "exercise_distance_scale_check" CHECK (("mod_training"."exercise"."distance_scale" IS NOT NULL) = ('distance' = ANY("mod_training"."exercise"."performance_fields"))
        AND ("mod_training"."exercise"."distance_scale" IS NULL OR "mod_training"."exercise"."distance_scale" IN ('short', 'long'))),
	CONSTRAINT "exercise_equipment_check" CHECK (("mod_training"."exercise"."equipment_requirement" IN ('unknown', 'none') AND "mod_training"."exercise"."equipment_needs" IS NULL)
        OR ("mod_training"."exercise"."equipment_requirement" = 'needs' AND jsonb_typeof("mod_training"."exercise"."equipment_needs") = 'array'
          AND jsonb_array_length("mod_training"."exercise"."equipment_needs") > 0)),
	CONSTRAINT "exercise_system_check" CHECK ("mod_training"."exercise"."owner_id" IS NOT NULL OR ("mod_training"."exercise"."activity_category_id" IS NOT NULL AND "mod_training"."exercise"."equipment_requirement" <> 'unknown')),
	CONSTRAINT "exercise_catalogue_key_check" CHECK ("mod_training"."exercise"."catalogue_key" IS NULL OR "mod_training"."exercise"."owner_id" IS NULL)
);
--> statement-breakpoint
CREATE TABLE "mod_training"."family" (
	"id" uuid PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"catalogue_key" text,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"retired_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "mod_training"."muscle_group" (
	"id" text PRIMARY KEY NOT NULL,
	"retired" boolean NOT NULL
);
--> statement-breakpoint
CREATE TABLE "mod_training"."performance_field" (
	"id" text PRIMARY KEY NOT NULL,
	"value_type" text NOT NULL,
	"canonical_unit" text,
	"retired" boolean NOT NULL
);
--> statement-breakpoint
ALTER TABLE "mod_training"."exercise" ADD CONSTRAINT "exercise_activity_category_id_activity_category_id_fk" FOREIGN KEY ("activity_category_id") REFERENCES "mod_training"."activity_category"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mod_training"."exercise" ADD CONSTRAINT "exercise_family_id_family_id_fk" FOREIGN KEY ("family_id") REFERENCES "mod_training"."family"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "activity_category_catalogue_key_idx" ON "mod_training"."activity_category" USING btree ("catalogue_key");--> statement-breakpoint
CREATE UNIQUE INDEX "equipment_catalogue_key_idx" ON "mod_training"."equipment" USING btree ("catalogue_key");--> statement-breakpoint
CREATE UNIQUE INDEX "exercise_catalogue_key_idx" ON "mod_training"."exercise" USING btree ("catalogue_key");--> statement-breakpoint
CREATE INDEX "exercise_owner_idx" ON "mod_training"."exercise" USING btree ("owner_id") WHERE "mod_training"."exercise"."owner_id" IS NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "family_catalogue_key_idx" ON "mod_training"."family" USING btree ("catalogue_key");--> statement-breakpoint
-- Hand-written: a FK to core's user for integrity only (spec #21), outside Drizzle's schema.
ALTER TABLE "mod_training"."exercise" ADD CONSTRAINT "exercise_owner_id_core_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "core"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
-- Hand-written: core's principal + history pattern, creating each table's history and triggers.
SELECT core.enable_history('mod_training', 'exercise');--> statement-breakpoint
SELECT core.enable_history('mod_training', 'activity_category');--> statement-breakpoint
SELECT core.enable_history('mod_training', 'family');--> statement-breakpoint
SELECT core.enable_history('mod_training', 'equipment');
