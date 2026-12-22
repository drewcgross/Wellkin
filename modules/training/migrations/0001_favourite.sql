CREATE TABLE "mod_training"."favourite" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"exercise_id" uuid NOT NULL,
	"created_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "mod_training"."favourite" ADD CONSTRAINT "favourite_exercise_id_exercise_id_fk" FOREIGN KEY ("exercise_id") REFERENCES "mod_training"."exercise"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "favourite_user_exercise_idx" ON "mod_training"."favourite" USING btree ("user_id","exercise_id");--> statement-breakpoint
-- Hand-written: a FK to core's user for integrity only (spec #21), and core's history pattern.
ALTER TABLE "mod_training"."favourite" ADD CONSTRAINT "favourite_user_id_core_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "core"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
SELECT core.enable_history('mod_training', 'favourite');
