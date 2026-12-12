CREATE TABLE "mod_biometrics"."reading" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"measure_id" text NOT NULL,
	"value" double precision NOT NULL,
	"entered_value" double precision NOT NULL,
	"entered_unit" text NOT NULL,
	"taken_at" timestamp with time zone NOT NULL,
	"note" text,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "mod_biometrics"."reading" ADD CONSTRAINT "reading_measure_id_measure_id_fk" FOREIGN KEY ("measure_id") REFERENCES "mod_biometrics"."measure"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "reading_user_measure_taken_idx" ON "mod_biometrics"."reading" USING btree ("user_id","measure_id","taken_at" DESC NULLS LAST,"id" DESC NULLS LAST) WHERE "mod_biometrics"."reading"."deleted_at" IS NULL;--> statement-breakpoint
-- Hand-written: a FK to core's user for integrity only (spec #21), outside Drizzle's schema.
ALTER TABLE "mod_biometrics"."reading" ADD CONSTRAINT "reading_user_id_core_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "core"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
-- Hand-written: core's principal + history pattern, creating reading_history and its triggers.
SELECT core.enable_history('mod_biometrics', 'reading');
