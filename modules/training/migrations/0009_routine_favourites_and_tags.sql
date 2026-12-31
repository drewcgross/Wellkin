CREATE TABLE "mod_training"."routine_favourite" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"routine_id" uuid NOT NULL,
	"created_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "mod_training"."routine_personal_tag" (
	"id" uuid PRIMARY KEY NOT NULL,
	"personal_tag_id" uuid NOT NULL,
	"routine_id" uuid NOT NULL,
	"created_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "mod_training"."routine_favourite" ADD CONSTRAINT "routine_favourite_routine_id_routine_id_fk" FOREIGN KEY ("routine_id") REFERENCES "mod_training"."routine"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mod_training"."routine_personal_tag" ADD CONSTRAINT "routine_personal_tag_personal_tag_id_personal_tag_id_fk" FOREIGN KEY ("personal_tag_id") REFERENCES "mod_training"."personal_tag"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mod_training"."routine_personal_tag" ADD CONSTRAINT "routine_personal_tag_routine_id_routine_id_fk" FOREIGN KEY ("routine_id") REFERENCES "mod_training"."routine"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "routine_favourite_user_routine_idx" ON "mod_training"."routine_favourite" USING btree ("user_id","routine_id");--> statement-breakpoint
CREATE UNIQUE INDEX "routine_personal_tag_tag_routine_idx" ON "mod_training"."routine_personal_tag" USING btree ("personal_tag_id","routine_id");--> statement-breakpoint
-- Hand-written: a FK to core's user for integrity only (spec #21), and core's history pattern.
-- Exercise favourites, personal tags and their history are left as they are (ADR 0013).
ALTER TABLE "mod_training"."routine_favourite" ADD CONSTRAINT "routine_favourite_user_id_core_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "core"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
SELECT core.enable_history('mod_training', 'routine_favourite');--> statement-breakpoint
SELECT core.enable_history('mod_training', 'routine_personal_tag');
