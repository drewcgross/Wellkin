CREATE SCHEMA "mod_biometrics";
--> statement-breakpoint
CREATE TABLE "mod_biometrics"."measure" (
	"id" text PRIMARY KEY NOT NULL,
	"canonical_unit" text NOT NULL
);
