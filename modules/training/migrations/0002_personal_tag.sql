CREATE TABLE "mod_training"."exercise_personal_tag" (
	"id" uuid PRIMARY KEY NOT NULL,
	"personal_tag_id" uuid NOT NULL,
	"exercise_id" uuid NOT NULL,
	"created_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "mod_training"."personal_tag" (
	"id" uuid PRIMARY KEY NOT NULL,
	"owner_id" uuid NOT NULL,
	"name" text NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "mod_training"."exercise_personal_tag" ADD CONSTRAINT "exercise_personal_tag_personal_tag_id_personal_tag_id_fk" FOREIGN KEY ("personal_tag_id") REFERENCES "mod_training"."personal_tag"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mod_training"."exercise_personal_tag" ADD CONSTRAINT "exercise_personal_tag_exercise_id_exercise_id_fk" FOREIGN KEY ("exercise_id") REFERENCES "mod_training"."exercise"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "exercise_personal_tag_tag_exercise_idx" ON "mod_training"."exercise_personal_tag" USING btree ("personal_tag_id","exercise_id");--> statement-breakpoint
CREATE UNIQUE INDEX "personal_tag_owner_name_idx" ON "mod_training"."personal_tag" USING btree ("owner_id",lower("name"));--> statement-breakpoint
-- Hand-written: a FK to core's user for integrity only (spec #21), and core's history pattern.
ALTER TABLE "mod_training"."personal_tag" ADD CONSTRAINT "personal_tag_owner_id_core_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "core"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
SELECT core.enable_history('mod_training', 'personal_tag');--> statement-breakpoint
SELECT core.enable_history('mod_training', 'exercise_personal_tag');
