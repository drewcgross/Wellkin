CREATE TABLE "sys_content"."customization" (
	"id" uuid PRIMARY KEY NOT NULL,
	"version_id" uuid NOT NULL,
	"key" text NOT NULL,
	"wording" text NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "customization_version_key_unique" UNIQUE("version_id","key")
);
--> statement-breakpoint
CREATE TABLE "sys_content"."version" (
	"id" uuid PRIMARY KEY NOT NULL,
	"owner" text NOT NULL,
	"number" integer NOT NULL,
	"description" text,
	"state" text NOT NULL,
	"published_at" timestamp with time zone,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "version_owner_number_unique" UNIQUE("owner","number"),
	CONSTRAINT "version_state_check" CHECK ("sys_content"."version"."state" IN ('draft', 'published')),
	CONSTRAINT "version_published_at_check" CHECK (("sys_content"."version"."state" = 'published') = ("sys_content"."version"."published_at" IS NOT NULL)),
	CONSTRAINT "version_discarded_draft_check" CHECK ("sys_content"."version"."deleted_at" IS NULL OR "sys_content"."version"."state" = 'draft')
);
--> statement-breakpoint
ALTER TABLE "sys_content"."customization" ADD CONSTRAINT "customization_version_id_version_id_fk" FOREIGN KEY ("version_id") REFERENCES "sys_content"."version"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
-- Hand-written: core's principal + history pattern, creating version_history, customization_history and their triggers.
SELECT core.enable_history('sys_content', 'version');--> statement-breakpoint
SELECT core.enable_history('sys_content', 'customization');
