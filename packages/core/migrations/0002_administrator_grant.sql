CREATE TABLE "core"."administrator_grant" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"granted_at" timestamp with time zone NOT NULL,
	"granted_by_kind" text NOT NULL,
	"granted_by_id" text NOT NULL,
	CONSTRAINT "administrator_grant_granted_by_kind_check" CHECK (granted_by_kind IN ('user', 'agent', 'system', 'seed'))
);
--> statement-breakpoint
ALTER TABLE "core"."administrator_grant" ADD CONSTRAINT "administrator_grant_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "core"."user"("id") ON DELETE no action ON UPDATE no action;