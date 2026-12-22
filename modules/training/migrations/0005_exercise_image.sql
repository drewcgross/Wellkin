-- Hand-written note: no core.enable_history for this table. Images are only added and removed,
-- and a snapshot of each would cost several times its size (#240).
CREATE TABLE "mod_training"."exercise_image" (
	"id" uuid PRIMARY KEY NOT NULL,
	"exercise_id" uuid NOT NULL,
	"image" "bytea" NOT NULL,
	"width" integer NOT NULL,
	"height" integer NOT NULL,
	"thumbnail" "bytea" NOT NULL,
	"created_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "mod_training"."exercise_image" ADD CONSTRAINT "exercise_image_exercise_id_exercise_id_fk" FOREIGN KEY ("exercise_id") REFERENCES "mod_training"."exercise"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "exercise_image_exercise_idx" ON "mod_training"."exercise_image" USING btree ("exercise_id","created_at");
