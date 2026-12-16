import { sql } from "drizzle-orm";
import { check, integer, pgSchema, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { PrincipalKind } from "../capability/principal.ts";
import { DateFormat, TimeFormat, Weekday } from "../time/date-time-format.ts";
import { UnitSystem } from "../user/user.ts";

/** Core owns the `core` Postgres schema; modules never read it directly (issue #21). */
export const core = pgSchema("core");

const unitSystems = Object.values(UnitSystem);
const principalKinds = Object.values(PrincipalKind);
const dateFormats = Object.values(DateFormat);
const timeFormats = Object.values(TimeFormat);
const weekdays = Object.values(Weekday);

/** A check that `column` holds one of `values`. */
const oneOf = (column: string, values: readonly string[]) =>
  sql.raw(`${column} IN (${values.map((value) => `'${value}'`).join(", ")})`);

export const user = core.table(
  "user",
  {
    id: uuid("id").primaryKey(),
    displayName: text("display_name").notNull(),
    unitSystem: text("unit_system", { enum: [UnitSystem.Metric, UnitSystem.Imperial] }).notNull(),
    timeZone: text("time_zone").notNull(),
    dateFormat: text("date_format", {
      enum: [DateFormat.MonthFirst, DateFormat.DayFirst, DateFormat.Iso],
    })
      .notNull()
      .default(DateFormat.MonthFirst),
    timeFormat: text("time_format", {
      enum: [TimeFormat.TwelveHour, TimeFormat.TwentyFourHour],
    })
      .notNull()
      .default(TimeFormat.TwelveHour),
    firstDayOfWeek: text("first_day_of_week", {
      enum: [
        Weekday.Monday,
        Weekday.Tuesday,
        Weekday.Wednesday,
        Weekday.Thursday,
        Weekday.Friday,
        Weekday.Saturday,
        Weekday.Sunday,
      ],
    })
      .notNull()
      .default(Weekday.Monday),
    version: integer("version").notNull().default(1),
    // Written from the injected clock, never a database default, so tests stay deterministic.
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
  },
  (table) => [
    check(
      "user_unit_system_check",
      sql.raw(`${table.unitSystem.name} IN (${unitSystems.map((s) => `'${s}'`).join(", ")})`),
    ),
    check("user_date_format_check", oneOf(table.dateFormat.name, dateFormats)),
    check("user_time_format_check", oneOf(table.timeFormat.name, timeFormats)),
    check("user_first_day_of_week_check", oneOf(table.firstDayOfWeek.name, weekdays)),
  ],
);

/**
 * Users who may use administration tools (ADR 0008). Kept apart from `user` so it can move to
 * a `system.users` module later. Granted only by backend configuration and the dev seed.
 */
export const administratorGrant = core.table(
  "administrator_grant",
  {
    userId: uuid("user_id")
      .primaryKey()
      .references(() => user.id),
    grantedAt: timestamp("granted_at", { withTimezone: true }).notNull(),
    grantedByKind: text("granted_by_kind", {
      enum: [PrincipalKind.User, PrincipalKind.Agent, PrincipalKind.System, PrincipalKind.Seed],
    }).notNull(),
    grantedById: text("granted_by_id").notNull(),
  },
  (table) => [
    check(
      "administrator_grant_granted_by_kind_check",
      sql.raw(`${table.grantedByKind.name} IN (${principalKinds.map((k) => `'${k}'`).join(", ")})`),
    ),
  ],
);
