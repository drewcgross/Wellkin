import { sql } from "drizzle-orm";
import {
  check,
  date,
  doublePrecision,
  index,
  integer,
  pgSchema,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import type { Direction, GoalKind, GoalState } from "../goal-terms.ts";

/** The only schema the module owns (spec #21 "Wellness module contract"). */
export const goalsSchema = pgSchema("mod_goals");

/**
 * One row per goal (spec #21 "Goals module"). `kind` tells a reach-a-value goal from the
 * recurring goals the contract is shaped for. The metric, kind and direction never change after
 * creation; `target` is in `target_unit`, the metric's canonical unit when the goal was set, so
 * the goal still reads correctly while the metric's module is dark. History is kept by core's
 * trigger (`goal_history`).
 */
export const goal = goalsSchema.table(
  "goal",
  {
    id: uuid("id").primaryKey(),
    // A FK to core's user, for integrity only, is added in the migration.
    userId: uuid("user_id").notNull(),
    metricId: text("metric_id").notNull(),
    kind: text("kind").$type<GoalKind>().notNull(),
    direction: text("direction").$type<Direction>().notNull(),
    target: doublePrecision("target").notNull(),
    targetUnit: text("target_unit").notNull(),
    // A calendar date in the user's timezone, not an instant.
    deadline: date("deadline", { mode: "string" }),
    state: text("state").$type<GoalState>().notNull(),
    closingNote: text("closing_note"),
    closedAt: timestamp("closed_at", { withTimezone: true }),
    version: integer("version").notNull().default(1),
    // Written from the injected clock, never a database default, so tests stay deterministic.
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
  },
  (table) => [
    check("goal_kind_check", sql`${table.kind} IN ('reach')`),
    check("goal_direction_check", sql`${table.direction} IN ('at_most', 'at_least')`),
    check("goal_state_check", sql`${table.state} IN ('active', 'closed')`),
    // At most one active goal per metric; past goals are kept.
    uniqueIndex("goal_one_active_per_metric_idx")
      .on(table.userId, table.metricId)
      .where(sql`${table.state} = 'active'`),
    // Serves listGoals: one state, newest first, id tiebreak.
    index("goal_user_state_created_idx").on(
      table.userId,
      table.state,
      table.createdAt.desc(),
      table.id.desc(),
    ),
  ],
);
