CREATE TABLE "sys_account"."picture" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"image" bytea NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "picture_image_size_check" CHECK (octet_length("sys_account"."picture"."image") <= 204800)
);
--> statement-breakpoint
CREATE UNIQUE INDEX "picture_user_live_unique" ON "sys_account"."picture" USING btree ("user_id") WHERE "sys_account"."picture"."deleted_at" IS NULL;--> statement-breakpoint
-- Hand-written: a FK to core's user, and core's principal + history pattern.
ALTER TABLE "sys_account"."picture" ADD CONSTRAINT "picture_user_id_core_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "core"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
SELECT core.enable_history('sys_account', 'picture');
