import { sql } from "drizzle-orm";
import {
  check,
  customType,
  date,
  integer,
  pgSchema,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { AvatarChoice, NAME_MAX, PICTURE_MAX_BYTES, PRONOUNS_MAX } from "../account-terms.ts";

/** `values` as a SQL list of string literals, for an `IN` check. */
const literals = (values: readonly string[]) =>
  sql.raw(values.map((value) => `'${value}'`).join(", "));

// A check constraint can't read a constant, so the limits are written into its SQL.
const limit = (value: number) => sql.raw(String(value));

/** The only schema the system module owns (ADR 0009, ADR 0011). */
export const accountSchema = pgSchema("sys_account");

/**
 * One row per user, keyed by the core user id (its foreign key is hand-written in the migration):
 * their account (username, email), personal details (names, pronouns, date of birth) and avatar choice. History is
 * kept by core's trigger (`account_history`). Usernames and emails are unique ignoring case; an email is stored lowercase.
 */
export const account = accountSchema.table(
  "account",
  {
    // The core user's id: the history trigger keys history rows by a uuid `id`.
    id: uuid("id").primaryKey(),
    username: text("username").notNull(),
    email: text("email").notNull(),
    firstName: text("first_name"),
    lastName: text("last_name"),
    preferredName: text("preferred_name"),
    // Stored explicitly, so a picture uploaded later never silently replaces the initials.
    avatar: text("avatar").$type<AvatarChoice>().notNull().default(AvatarChoice.Initials),
    pronouns: text("pronouns"),
    // A calendar date; the age it gives is worked out on read, never stored.
    dateOfBirth: date("date_of_birth", { mode: "string" }),
    // Of the personal details, for `expectedVersion` checks.
    version: integer("version").notNull().default(1),
    // Written from the injected clock, never a database default, so tests stay deterministic.
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
  },
  (table) => [
    uniqueIndex("account_username_unique").on(sql`lower(${table.username})`),
    uniqueIndex("account_email_unique").on(table.email),
    check("account_username_check", sql`${table.username} ~ '^[A-Za-z0-9._-]{3,32}$'`),
    check(
      "account_email_check",
      sql`${table.email} = lower(${table.email}) AND ${table.email} ~ '^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$'`,
    ),
    check(
      "account_avatar_check",
      sql`${table.avatar} IN (${literals(Object.values(AvatarChoice))})`,
    ),
    check(
      "account_name_length_check",
      sql`char_length(${table.firstName}) <= ${limit(NAME_MAX)} AND char_length(${table.lastName}) <= ${limit(NAME_MAX)} AND char_length(${table.preferredName}) <= ${limit(NAME_MAX)}`,
    ),
    check(
      "account_pronouns_length_check",
      sql`char_length(${table.pronouns}) <= ${limit(PRONOUNS_MAX)}`,
    ),
  ],
);

/** Raw bytes, as Postgres `bytea`. */
const bytes = customType<{ data: Buffer; driverData: Buffer }>({ dataType: () => "bytea" });

/**
 * The avatar pictures a user uploaded: at most one live (not deleted) per user, the one their avatar
 * shows when they choose a picture. Replacing or removing one soft-deletes it. History is kept by
 * core's trigger (`picture_history`).
 */
export const picture = accountSchema.table(
  "picture",
  {
    id: uuid("id").primaryKey(),
    // Its foreign key to the core user is hand-written in the migration.
    userId: uuid("user_id").notNull(),
    /** A WebP file, checked on upload. */
    image: bytes("image").notNull(),
    version: integer("version").notNull().default(1),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (table) => [
    uniqueIndex("picture_user_live_unique").on(table.userId).where(sql`${table.deletedAt} IS NULL`),
    check(
      "picture_image_size_check",
      sql`octet_length(${table.image}) <= ${limit(PICTURE_MAX_BYTES)}`,
    ),
  ],
);
