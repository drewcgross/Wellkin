CREATE TABLE "mod_biometrics"."check_in" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"provided" text,
	"name" text,
	"members" text[] NOT NULL,
	"position" integer NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "check_in_user_provided_unique" UNIQUE("user_id","provided"),
	CONSTRAINT "check_in_named_check" CHECK ("mod_biometrics"."check_in"."name" IS NOT NULL OR "mod_biometrics"."check_in"."provided" IS NOT NULL)
);
--> statement-breakpoint
CREATE INDEX "check_in_user_position_idx" ON "mod_biometrics"."check_in" USING btree ("user_id","position") WHERE "mod_biometrics"."check_in"."deleted_at" IS NULL;--> statement-breakpoint
-- Hand-written: core's principal + history pattern, and a FK to core's user.
ALTER TABLE "mod_biometrics"."check_in" ADD CONSTRAINT "check_in_user_id_core_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "core"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
SELECT core.enable_history('mod_biometrics', 'check_in');
