-- Hand-written: a user's name moves to system.account's personal details (ADR 0011). That module's
-- migration, which runs after core's, copies `display_name` into each user's first name and then
-- drops it, so the column can't be dropped here. Until then it is optional, and core writes none.
ALTER TABLE "core"."user" ALTER COLUMN "display_name" DROP NOT NULL;
