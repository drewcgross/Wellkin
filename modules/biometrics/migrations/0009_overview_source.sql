CREATE TABLE "mod_biometrics"."overview_source" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"tracking_group_id" uuid,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "overview_source_user_unique" UNIQUE("user_id")
);
--> statement-breakpoint
ALTER TABLE "mod_biometrics"."overview_source" ADD CONSTRAINT "overview_source_tracking_group_id_tracking_group_id_fk" FOREIGN KEY ("tracking_group_id") REFERENCES "mod_biometrics"."tracking_group"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
-- Hand-written: core's principal + history pattern, and a FK to core's user.
ALTER TABLE "mod_biometrics"."overview_source" ADD CONSTRAINT "overview_source_user_id_core_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "core"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
SELECT core.enable_history('mod_biometrics', 'overview_source');