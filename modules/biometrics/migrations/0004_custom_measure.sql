ALTER TABLE "mod_biometrics"."measure" ADD COLUMN "owner_id" uuid;--> statement-breakpoint
ALTER TABLE "mod_biometrics"."measure" ADD COLUMN "name" text;--> statement-breakpoint
ALTER TABLE "mod_biometrics"."measure" ADD COLUMN "description" text;--> statement-breakpoint
ALTER TABLE "mod_biometrics"."measure" ADD COLUMN "version" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "mod_biometrics"."measure" ADD COLUMN "created_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "mod_biometrics"."measure" ADD COLUMN "updated_at" timestamp with time zone;--> statement-breakpoint
CREATE INDEX "measure_owner_idx" ON "mod_biometrics"."measure" USING btree ("owner_id") WHERE "mod_biometrics"."measure"."owner_id" IS NOT NULL;--> statement-breakpoint
ALTER TABLE "mod_biometrics"."measure" ADD CONSTRAINT "measure_origin_check" CHECK (("mod_biometrics"."measure"."owner_id" IS NULL AND "mod_biometrics"."measure"."name" IS NULL AND "mod_biometrics"."measure"."description" IS NULL AND "mod_biometrics"."measure"."created_at" IS NULL AND "mod_biometrics"."measure"."updated_at" IS NULL) OR ("mod_biometrics"."measure"."owner_id" IS NOT NULL AND "mod_biometrics"."measure"."name" IS NOT NULL AND "mod_biometrics"."measure"."description" IS NOT NULL AND "mod_biometrics"."measure"."created_at" IS NOT NULL AND "mod_biometrics"."measure"."updated_at" IS NOT NULL));--> statement-breakpoint
-- Hand-written: a FK to core's user, and core's history pattern for custom measures only. A standard
-- measure's kebab-case id is no uuid, and it is reference data synced from code, not a user's record.
ALTER TABLE "mod_biometrics"."measure" ADD CONSTRAINT "measure_owner_id_core_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "core"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
SELECT core.enable_history('mod_biometrics', 'measure');--> statement-breakpoint
DROP TRIGGER "record_history" ON "mod_biometrics"."measure";--> statement-breakpoint
CREATE TRIGGER "record_history" AFTER INSERT OR UPDATE ON "mod_biometrics"."measure" FOR EACH ROW WHEN (NEW."owner_id" IS NOT NULL) EXECUTE FUNCTION core.record_history();
