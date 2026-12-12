CREATE SCHEMA "mod_goals";
--> statement-breakpoint
CREATE TABLE "mod_goals"."goal" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"metric_id" text NOT NULL,
	"kind" text NOT NULL,
	"direction" text NOT NULL,
	"target" double precision NOT NULL,
	"target_unit" text NOT NULL,
	"deadline" date,
	"state" text NOT NULL,
	"closing_note" text,
	"closed_at" timestamp with time zone,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "goal_kind_check" CHECK ("mod_goals"."goal"."kind" IN ('reach')),
	CONSTRAINT "goal_direction_check" CHECK ("mod_goals"."goal"."direction" IN ('at_most', 'at_least')),
	CONSTRAINT "goal_state_check" CHECK ("mod_goals"."goal"."state" IN ('active', 'closed'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX "goal_one_active_per_metric_idx" ON "mod_goals"."goal" USING btree ("user_id","metric_id") WHERE "mod_goals"."goal"."state" = 'active';--> statement-breakpoint
CREATE INDEX "goal_user_state_created_idx" ON "mod_goals"."goal" USING btree ("user_id","state","created_at" DESC NULLS LAST,"id" DESC NULLS LAST);--> statement-breakpoint
-- Hand-written: a FK to core's user for integrity only (spec #21), outside Drizzle's schema.
ALTER TABLE "mod_goals"."goal" ADD CONSTRAINT "goal_user_id_core_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "core"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
-- Hand-written: core's principal + history pattern, creating goal_history and its triggers.
SELECT core.enable_history('mod_goals', 'goal');
