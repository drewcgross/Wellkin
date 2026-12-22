CREATE TABLE "mod_training"."reference_link" (
	"id" uuid PRIMARY KEY NOT NULL,
	"exercise_id" uuid NOT NULL,
	"url" text NOT NULL,
	"label" text,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "mod_training"."reference_link" ADD CONSTRAINT "reference_link_exercise_id_exercise_id_fk" FOREIGN KEY ("exercise_id") REFERENCES "mod_training"."exercise"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "reference_link_exercise_idx" ON "mod_training"."reference_link" USING btree ("exercise_id","created_at") WHERE "mod_training"."reference_link"."deleted_at" IS NULL;--> statement-breakpoint
-- Hand-written: core's history pattern.
SELECT core.enable_history('mod_training', 'reference_link');
