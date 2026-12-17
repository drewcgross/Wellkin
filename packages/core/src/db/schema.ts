import { sql } from "drizzle-orm";
import { check, integer, pgSchema, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { PrincipalKind } from "../capability/principal.ts";
import { DateFormat, TimeFormat, Weekday } from "../time/date-time-format.ts";
import { UnitSystem } from "../user/user.ts";

/** Core owns the `core` Postgres schema; modules never read it directly (issue #21). */
export const core = pgSchema("core");

/** An enumeration's values, as the non-empty tuple a text column's `enum` takes. */
function valuesOf<T extends string>(enumeration: Readonly<Record<string, T>>): [T, ...T[]] {
  const [first, ...rest] = Object.values(enumeration);
  if (first === undefined) throw new Error("An enumeration has at least one value");
  return [first, ...rest];
}

const unitSystems = valuesOf(UnitSystem);
const principalKinds = valuesOf(PrincipalKind);
const dateFormats = valuesOf(DateFormat);
const timeFormats = valuesOf(TimeFormat);
const weekdays = valuesOf(Weekday);

/** A check that `column` holds one of `values`. */
const oneOf = (column: string, values: readonly string[]) =>
  sql.raw(`${column} IN (${values.map((value) => `'${value}'`).join(", ")})`);

export const user = core.table(
  "user",
  {
    id: uuid("id").primaryKey(),
    unitSystem: text("unit_system", { enum: unitSystems }).notNull(),
    timeZone: text("time_zone").notNull(),
    dateFormat: text("date_format", { enum: dateFormats }).notNull().default(DateFormat.MonthFirst),
    timeFormat: text("time_format", { enum: timeFormats }).notNull().default(TimeFormat.TwelveHour),
    firstDayOfWeek: text("first_day_of_week", { enum: weekdays }).notNull().default(Weekday.Monday),
    version: integer("version").notNull().default(1),
    // Written from the injected clock, never a database default, so tests stay deterministic.
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
  },
  (table) => [
    check("user_unit_system_check", oneOf(table.unitSystem.name, unitSystems)),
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
    grantedByKind: text("granted_by_kind", { enum: principalKinds }).notNull(),
    grantedById: text("granted_by_id").notNull(),
  },
  (table) => [
    check(
      "administrator_grant_granted_by_kind_check",
      oneOf(table.grantedByKind.name, principalKinds),
    ),
  ],
);
