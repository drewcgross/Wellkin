CREATE TABLE "sys_content"."live_version" (
	"id" uuid PRIMARY KEY NOT NULL,
	"owner" text NOT NULL,
	"version_id" uuid NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "live_version_owner_unique" UNIQUE("owner")
);
--> statement-breakpoint
ALTER TABLE "sys_content"."live_version" ADD CONSTRAINT "live_version_version_id_version_id_fk" FOREIGN KEY ("version_id") REFERENCES "sys_content"."version"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
-- Hand-written: core's principal + history pattern, so every move of the pointer is attributed.
SELECT core.enable_history('sys_content', 'live_version');
