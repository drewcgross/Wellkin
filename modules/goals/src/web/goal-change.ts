import { type Capabilities, FailedResult, type WellkinClient } from "@wellkin/client";
import { ErrorCode } from "@wellkin/core";
import { z } from "zod";

// What the edit and close forms share: sending a change and telling a stale goal from a failure.

export type EditGoalInput = Capabilities["modules.goals.editGoal"]["input"];
export type CloseGoalInput = Capabilities["modules.goals.closeGoal"]["input"];

/** The closing note's maximum, in characters (code points), as the server counts it. */
export const NOTE_MAX_LENGTH = 500;

export const noteTooLong = (note: string) => Array.from(note.trim()).length > NOTE_MAX_LENGTH;

export async function editGoal(client: WellkinClient, input: EditGoalInput) {
  const result = await client.invoke("modules.goals.editGoal", input);
  if (!result.ok) throw new FailedResult(result.error);
  return result.value;
}

export async function closeGoal(client: WellkinClient, input: CloseGoalInput) {
  const result = await client.invoke("modules.goals.closeGoal", input);
  if (!result.ok) throw new FailedResult(result.error);
  return result.value;
}

const closedViolation = z.object({
  violations: z.array(z.object({ field: z.string(), rule: z.string() })),
});

/**
 * Whether a change failed because the goal is not as the user saw it: changed since (`conflict`)
 * or closed since (`rule_violation` on `state`). Either way the remedy is to reload it.
 */
export function isStaleGoal(error: Error): boolean {
  if (!(error instanceof FailedResult)) return false;
  const { code, details } = error.failure;
  if (code === ErrorCode.Conflict) return true;
  if (code !== ErrorCode.RuleViolation) return false;
  const parsed = closedViolation.safeParse(details);
  return parsed.success && parsed.data.violations.some(({ field }) => field === "state");
}

/** The failed change's Result code; anything that is not a Result is `internal`. */
export function failureCode(error: Error): ErrorCode {
  return error instanceof FailedResult ? error.failure.code : ErrorCode.Internal;
}
