CREATE SCHEMA "core";
--> statement-breakpoint
CREATE TABLE "core"."user" (
	"id" uuid PRIMARY KEY NOT NULL,
	"display_name" text NOT NULL,
	"unit_system" text NOT NULL,
	"time_zone" text NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "user_unit_system_check" CHECK (unit_system IN ('metric', 'imperial'))
);
