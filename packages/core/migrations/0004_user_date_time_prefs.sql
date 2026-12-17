ALTER TABLE "core"."user" ADD COLUMN "date_format" text DEFAULT 'month-first' NOT NULL;--> statement-breakpoint
ALTER TABLE "core"."user" ADD COLUMN "time_format" text DEFAULT '12h' NOT NULL;--> statement-breakpoint
ALTER TABLE "core"."user" ADD COLUMN "first_day_of_week" text DEFAULT 'monday' NOT NULL;--> statement-breakpoint
ALTER TABLE "core"."user" ADD CONSTRAINT "user_date_format_check" CHECK (date_format IN ('month-first', 'day-first', 'iso'));--> statement-breakpoint
ALTER TABLE "core"."user" ADD CONSTRAINT "user_time_format_check" CHECK (time_format IN ('12h', '24h'));--> statement-breakpoint
ALTER TABLE "core"."user" ADD CONSTRAINT "user_first_day_of_week_check" CHECK (first_day_of_week IN ('monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'));--> statement-breakpoint
SELECT core.enable_history('core', 'user');
