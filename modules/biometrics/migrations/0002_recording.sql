CREATE TABLE "mod_biometrics"."measure_definition" (
	"id" uuid PRIMARY KEY NOT NULL,
	"measure_id" text NOT NULL,
	"value_type" text NOT NULL,
	"canonical_unit" text,
	"scale_min" integer,
	"scale_max" integer,
	"low_label" text,
	"high_label" text,
	"current" boolean NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "measure_definition_id_measure_unique" UNIQUE("id","measure_id"),
	CONSTRAINT "measure_definition_value_type_check" CHECK (("mod_biometrics"."measure_definition"."value_type" = 'quantity' AND "mod_biometrics"."measure_definition"."canonical_unit" IS NOT NULL AND "mod_biometrics"."measure_definition"."scale_min" IS NULL AND "mod_biometrics"."measure_definition"."scale_max" IS NULL AND "mod_biometrics"."measure_definition"."low_label" IS NULL AND "mod_biometrics"."measure_definition"."high_label" IS NULL) OR ("mod_biometrics"."measure_definition"."value_type" = 'scale' AND "mod_biometrics"."measure_definition"."canonical_unit" IS NULL AND "mod_biometrics"."measure_definition"."scale_min" < "mod_biometrics"."measure_definition"."scale_max"))
);
--> statement-breakpoint
CREATE TABLE "mod_biometrics"."recording" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"taken_at" timestamp with time zone NOT NULL,
	"note" text,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "recording_id_user_unique" UNIQUE("id","user_id")
);
--> statement-breakpoint
ALTER TABLE "mod_biometrics"."reading" DROP CONSTRAINT "reading_measure_id_measure_id_fk";
--> statement-breakpoint
DROP INDEX "mod_biometrics"."reading_user_measure_taken_idx";--> statement-breakpoint
ALTER TABLE "mod_biometrics"."reading" ADD COLUMN "recording_id" uuid;--> statement-breakpoint
ALTER TABLE "mod_biometrics"."reading" ADD COLUMN "definition_id" uuid;--> statement-breakpoint
-- Hand-written: core's principal + history pattern for the new tables, and a FK to core's user.
ALTER TABLE "mod_biometrics"."recording" ADD CONSTRAINT "recording_user_id_core_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "core"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
SELECT core.enable_history('mod_biometrics', 'measure_definition');--> statement-breakpoint
SELECT core.enable_history('mod_biometrics', 'recording');--> statement-breakpoint
-- Hand-written data migration (spec #51, ADR 0007), attributed in history to this migration.
SELECT
	set_config('wellkin.principal_kind', 'system', true),
	set_config('wellkin.principal_id', 'migration:mod_biometrics/0002_recording', true),
	set_config('wellkin.invocation_id', gen_random_uuid()::text, true),
	set_config('wellkin.correlation_id', gen_random_uuid()::text, true),
	set_config('wellkin.now', now()::text, true);--> statement-breakpoint
-- Each existing measure gets one definition: a quantity in its canonical unit.
INSERT INTO "mod_biometrics"."measure_definition" ("id", "measure_id", "value_type", "canonical_unit", "current", "created_at", "updated_at")
	SELECT uuidv7(), "id", 'quantity', "canonical_unit", true, now(), now() FROM "mod_biometrics"."measure";--> statement-breakpoint
-- Each existing reading becomes its own recording, under the reading's id, carrying its time, note
-- and lifecycle; a deleted reading's recording is deleted with it.
INSERT INTO "mod_biometrics"."recording" ("id", "user_id", "taken_at", "note", "version", "created_at", "updated_at", "deleted_at")
	SELECT "id", "user_id", "taken_at", "note", 1, "created_at", "updated_at", "deleted_at" FROM "mod_biometrics"."reading";--> statement-breakpoint
-- Re-pointing a reading is not a correction: its version stays.
UPDATE "mod_biometrics"."reading" AS r SET "recording_id" = r."id", "definition_id" = d."id"
	FROM "mod_biometrics"."measure_definition" AS d WHERE d."measure_id" = r."measure_id";--> statement-breakpoint
SELECT
	set_config('wellkin.principal_kind', '', true),
	set_config('wellkin.principal_id', '', true),
	set_config('wellkin.invocation_id', '', true),
	set_config('wellkin.correlation_id', '', true),
	set_config('wellkin.now', '', true);--> statement-breakpoint
ALTER TABLE "mod_biometrics"."reading" ALTER COLUMN "recording_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "mod_biometrics"."reading" ALTER COLUMN "definition_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "mod_biometrics"."measure_definition" ADD CONSTRAINT "measure_definition_measure_id_measure_id_fk" FOREIGN KEY ("measure_id") REFERENCES "mod_biometrics"."measure"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "measure_definition_current_idx" ON "mod_biometrics"."measure_definition" USING btree ("measure_id") WHERE "mod_biometrics"."measure_definition"."current" AND "mod_biometrics"."measure_definition"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX "recording_user_taken_idx" ON "mod_biometrics"."recording" USING btree ("user_id","taken_at" DESC NULLS LAST,"id" DESC NULLS LAST) WHERE "mod_biometrics"."recording"."deleted_at" IS NULL;--> statement-breakpoint
ALTER TABLE "mod_biometrics"."reading" ADD CONSTRAINT "reading_recording_fk" FOREIGN KEY ("recording_id","user_id") REFERENCES "mod_biometrics"."recording"("id","user_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mod_biometrics"."reading" ADD CONSTRAINT "reading_definition_fk" FOREIGN KEY ("definition_id","measure_id") REFERENCES "mod_biometrics"."measure_definition"("id","measure_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "reading_user_measure_idx" ON "mod_biometrics"."reading" USING btree ("user_id","measure_id") WHERE "mod_biometrics"."reading"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX "reading_recording_idx" ON "mod_biometrics"."reading" USING btree ("recording_id");