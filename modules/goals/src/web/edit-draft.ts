import { type DescriptorOf, roundToStep, type QuantityDisplay } from "@wellkin/core";
import type { GoalsMessages } from "../../messages.ts";
import type { Goal, GoalMetric } from "./display.ts";
import { limitsText, typedNumber } from "./goal-draft.ts";
import type { EditGoalInput } from "./goal-change.ts";

// The Edit goal form's rules, mirroring the server's so the common mistakes are caught before a
// round trip. Only changed fields are checked and sent, as the server re-checks only those.

type GoalsText = DescriptorOf<GoalsMessages>;

export interface EditDraft {
  target: string;
  /** Empty for no deadline. */
  deadline: string;
}

export type GoalChanges = Omit<EditGoalInput, "id" | "expectedVersion">;

/** The form as it opens: the goal as the user sees it, in their unit. */
export function editDraftOf(goal: Goal, display: QuantityDisplay): EditDraft {
  return {
    target: String(roundToStep(display.convert(goal.target), display.step)),
    deadline: goal.deadline ?? "",
  };
}

interface CheckOptions {
  metric: Pick<GoalMetric, "limits">;
  display: QuantityDisplay;
  today: string;
}

/** The fields the user changed from `initial`, or the inline errors that stop them being sent. */
export function checkEdit(
  draft: EditDraft,
  initial: EditDraft,
  { metric, display, today }: CheckOptions,
): { changes: GoalChanges } | { errors: Record<string, GoalsText> } {
  const errors: Record<string, GoalsText> = {};
  const changes: GoalChanges = {};
  if (draft.target !== initial.target) {
    const target = typedNumber(draft.target);
    if (target === null) errors.target = { key: "modules.goals.new.enterNumber" };
    else if (
      metric.limits &&
      (target < display.convert(metric.limits.min) || target > display.convert(metric.limits.max))
    ) {
      errors.target = limitsText(metric.limits, display);
    } else changes.target = { value: target, unit: display.unit };
  }
  if (draft.deadline !== initial.deadline) {
    if (draft.deadline !== "" && draft.deadline < today) {
      errors.deadline = { key: "modules.goals.new.inPast" };
    } else changes.deadline = draft.deadline === "" ? null : draft.deadline;
  }
  return Object.keys(errors).length > 0 ? { errors } : { changes };
}
