ALTER TABLE "sys_account"."account" ADD COLUMN "pronouns" text;--> statement-breakpoint
ALTER TABLE "sys_account"."account" ADD COLUMN "date_of_birth" date;--> statement-breakpoint
ALTER TABLE "sys_account"."account" ADD CONSTRAINT "account_pronouns_length_check" CHECK (char_length("sys_account"."account"."pronouns") <= 40);