import { sql } from "drizzle-orm";
import { check, integer, pgSchema, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { UnitSystem } from "../user/user.ts";

/** Core owns the `core` Postgres schema; modules never read it directly (issue #21). */
export const core = pgSchema("core");

const unitSystems = Object.values(UnitSystem);

export const user = core.table(
  "user",
  {
    id: uuid("id").primaryKey(),
    displayName: text("display_name").notNull(),
    unitSystem: text("unit_system", { enum: [UnitSystem.Metric, UnitSystem.Imperial] }).notNull(),
    timeZone: text("time_zone").notNull(),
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
  ],
);
