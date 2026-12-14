CREATE TABLE "mod_biometrics"."tracking_group" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"name" text NOT NULL,
	"members" text[] NOT NULL,
	"position" integer NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE INDEX "tracking_group_user_position_idx" ON "mod_biometrics"."tracking_group" USING btree ("user_id","position") WHERE "mod_biometrics"."tracking_group"."deleted_at" IS NULL;--> statement-breakpoint
-- Hand-written: core's principal + history pattern, and a FK to core's user.
ALTER TABLE "mod_biometrics"."tracking_group" ADD CONSTRAINT "tracking_group_user_id_core_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "core"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
SELECT core.enable_history('mod_biometrics', 'tracking_group');
