CREATE TABLE "mod_training"."available_equipment" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"equipment" uuid[],
	"version" integer NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "available_equipment_user_idx" ON "mod_training"."available_equipment" USING btree ("user_id");--> statement-breakpoint
-- Hand-written: a FK to core's user for integrity only (spec #21), and core's history pattern.
ALTER TABLE "mod_training"."available_equipment" ADD CONSTRAINT "available_equipment_user_id_core_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "core"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
SELECT core.enable_history('mod_training', 'available_equipment');
