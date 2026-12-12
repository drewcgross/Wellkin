import type { Capabilities } from "@wellkin/client";
import { type DescriptorOf, type QuantityDisplay } from "@wellkin/core";
import type { FieldErrorMessages } from "@wellkin/core/web";
import type { GoalsMessages } from "../../messages.ts";
import { Direction } from "../goal-terms.ts";
import type { GoalMetric } from "./display.ts";

// The New goal form's rules, mirroring the server's so the common mistakes are caught before a
// round trip, and the inline copy for each rule the server enforces.

type GoalsText = DescriptorOf<GoalsMessages>;
export type CreateGoalInput = Capabilities["modules.goals.createGoal"]["input"];

export interface Draft {
  metricId: string | null;
  target: string;
  /** The direction the user chose; `null` follows the one inferred from the latest value. */
  direction: Direction | null;
  deadline: string;
}

export const emptyDraft: Draft = { metricId: null, target: "", direction: null, deadline: "" };

/** The number typed, or `null` while it is not one. */
export function typedNumber(typed: string): number | null {
  const value = typed.trim() === "" ? Number.NaN : Number(typed.trim());
  return Number.isFinite(value) ? value : null;
}

/**
 * The direction a target implies from the metric's latest value: a target below the latest is to
 * get to or below it. `null` without a latest value or a typed target, or when they are equal.
 */
export function inferredDirection(
  metric: GoalMetric | undefined,
  target: string,
  display: QuantityDisplay | null,
): Direction | null {
  const value = typedNumber(target);
  if (!metric?.latest || value === null || display === null) return null;
  const latest = display.convert(metric.latest.value);
  if (value < latest) return Direction.AtMost;
  if (value > latest) return Direction.AtLeast;
  return null;
}

/** "Enter a target from 20 kg to 400 kg.", in the user's unit. */
export function limitsText(
  limits: NonNullable<GoalMetric["limits"]>,
  display: QuantityDisplay,
): GoalsText {
  return {
    key: "modules.goals.new.outsideLimits",
    values: { min: display.format(limits.min), max: display.format(limits.max) },
  };
}

/** The inline copy for each rule the server reports on a goal's fields. */
export function goalRuleMessages(
  metric: Pick<GoalMetric, "limits"> | undefined,
  display: QuantityDisplay | null,
): FieldErrorMessages {
  return {
    metricId: { already_active: { key: "modules.goals.new.alreadyActive" } satisfies GoalsText },
    target: metric?.limits && display ? { outside_limits: limitsText(metric.limits, display) } : {},
    deadline: { in_past: { key: "modules.goals.new.inPast" } satisfies GoalsText },
  };
}

interface CheckOptions {
  metric: GoalMetric | undefined;
  display: QuantityDisplay | null;
  direction: Direction | null;
  today: string;
}

/** The goal a draft describes, or the inline errors that stop it being sent. */
export function checkDraft(
  draft: Draft,
  { metric, display, direction, today }: CheckOptions,
): { goal: Omit<CreateGoalInput, "id"> } | { errors: Record<string, GoalsText> } {
  const errors: Record<string, GoalsText> = {};
  if (!metric || !display) errors.metricId = { key: "modules.goals.new.chooseMeasure" };
  else if (metric.activeGoalId !== null)
    errors.metricId = { key: "modules.goals.new.alreadyActive" };
  const target = typedNumber(draft.target);
  if (target === null) errors.target = { key: "modules.goals.new.enterNumber" };
  else if (metric?.limits && display) {
    const min = display.convert(metric.limits.min);
    const max = display.convert(metric.limits.max);
    if (target < min || target > max) errors.target = limitsText(metric.limits, display);
  }
  if (direction === null) errors.direction = { key: "modules.goals.new.chooseDirection" };
  if (draft.deadline !== "" && draft.deadline < today) {
    errors.deadline = { key: "modules.goals.new.inPast" };
  }
  if (!metric || !display || target === null || direction === null) return { errors };
  if (Object.keys(errors).length > 0) return { errors };
  return {
    goal: {
      metricId: metric.id,
      kind: "reach",
      direction,
      target: { value: target, unit: display.unit },
      deadline: draft.deadline === "" ? null : draft.deadline,
    },
  };
}
