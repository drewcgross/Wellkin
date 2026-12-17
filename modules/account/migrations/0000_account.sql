CREATE SCHEMA "sys_account";
--> statement-breakpoint
CREATE TABLE "sys_account"."account" (
	"id" uuid PRIMARY KEY NOT NULL,
	"username" text NOT NULL,
	"email" text NOT NULL,
	"first_name" text,
	"last_name" text,
	"preferred_name" text,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "account_username_check" CHECK ("sys_account"."account"."username" ~ '^[A-Za-z0-9._-]{3,32}$'),
	CONSTRAINT "account_email_check" CHECK ("sys_account"."account"."email" = lower("sys_account"."account"."email") AND "sys_account"."account"."email" ~ '^[^\s@]+@[^\s@]+\.[^\s@]+$'),
	CONSTRAINT "account_name_length_check" CHECK (char_length("sys_account"."account"."first_name") <= 100 AND char_length("sys_account"."account"."last_name") <= 100 AND char_length("sys_account"."account"."preferred_name") <= 100)
);
--> statement-breakpoint
CREATE UNIQUE INDEX "account_username_unique" ON "sys_account"."account" USING btree (lower("username"));--> statement-breakpoint
CREATE UNIQUE INDEX "account_email_unique" ON "sys_account"."account" USING btree ("email");--> statement-breakpoint
ALTER TABLE "sys_account"."account" ADD CONSTRAINT "account_id_core_user_id_fk" FOREIGN KEY ("id") REFERENCES "core"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
-- Hand-written from here: core's principal + history pattern, creating account_history and its triggers.
SELECT core.enable_history('sys_account', 'account');--> statement-breakpoint
-- Every existing user gets an account, attributed in its history to this migration. Their username
-- is their id's 32 hex digits, so it is unique, and their email a placeholder under `.invalid`, a
-- domain that never delivers mail. Their display name, trimmed, becomes their first name.
SELECT
	set_config('wellkin.principal_kind', 'system', true),
	set_config('wellkin.principal_id', 'migration', true),
	set_config('wellkin.invocation_id', 'sys_account/0000_account', true),
	set_config('wellkin.correlation_id', 'sys_account/0000_account', true),
	set_config('wellkin.now', now()::text, true);--> statement-breakpoint
INSERT INTO "sys_account"."account" ("id", "username", "email", "first_name", "created_at", "updated_at")
SELECT
	"id",
	replace("id"::text, '-', ''),
	replace("id"::text, '-', '') || '@users.wellkin.invalid',
	nullif(left(btrim("display_name"), 100), ''),
	now(),
	now()
FROM "core"."user";--> statement-breakpoint
SELECT
	set_config('wellkin.principal_kind', '', true),
	set_config('wellkin.principal_id', '', true),
	set_config('wellkin.invocation_id', '', true),
	set_config('wellkin.correlation_id', '', true),
	set_config('wellkin.now', '', true);--> statement-breakpoint
-- The name now lives here (ADR 0011); core stopped writing it in its own migration.
ALTER TABLE "core"."user" DROP COLUMN "display_name";
