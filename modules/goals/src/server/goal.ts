import { z } from "zod";
import { Direction, GoalKind, GoalState } from "../goal-terms.ts";
import type { goal } from "./schema.ts";

// The goal contract shared by every Goals capability (spec #21 "Goals module").

export type GoalRow = typeof goal.$inferSelect;

const quantity = z.object({ value: z.number(), unit: z.string() });
const point = z.object({
  takenAt: z.string().meta({ description: "ISO UTC instant." }),
  value: quantity.meta({ description: "In the metric's canonical unit." }),
});

/** Derived on every read from the metric's values; never stored. */
const progressOutput = z
  .discriminatedUnion("available", [
    z.object({
      available: z.literal(true),
      current: point.nullable().meta({
        description: "The metric's latest value (as of closing, once closed); null if none.",
      }),
      remaining: quantity.nullable().meta({
        description: "How far the current value is from the target; null when met or no value.",
      }),
      met: z.boolean().meta({ description: "Whether the current value meets the target." }),
      firstMetAt: z.string().nullable().meta({
        description:
          "When a value taken since the goal started (and before it closed) first met the target.",
      }),
    }),
    z.object({ available: z.literal(false) }),
  ])
  .meta({
    description:
      "Descriptive progress from the metric's values. Unavailable while the metric's module is: the goal is then read-only.",
  });

export const goalOutput = z.object({
  id: z.string(),
  metricId: z
    .string()
    .meta({ description: "The metric the goal is on, from `core.metrics.list`." }),
  kind: z.enum(Object.values(GoalKind)),
  direction: z.enum(Object.values(Direction)).meta({
    description: "`at_most`: met at or below the target; `at_least`: met at or above it.",
  }),
  target: quantity.meta({ description: "In the metric's canonical unit." }),
  deadline: z
    .string()
    .nullable()
    .meta({ description: "A calendar date (YYYY-MM-DD) in the user's timezone, if set." }),
  state: z.enum(Object.values(GoalState)),
  closingNote: z.string().nullable(),
  closedAt: z.string().nullable(),
  version: z.number().int().meta({ description: "Pass back as `expectedVersion` to change it." }),
  createdAt: z.string().meta({ description: "When the goal started." }),
  updatedAt: z.string(),
  deadlinePassed: z.boolean().meta({
    description: "Whether the deadline is before today (before the closing day, once closed).",
  }),
  progress: progressOutput,
});
export type GoalOutput = z.infer<typeof goalOutput>;
export type Progress = GoalOutput["progress"];
