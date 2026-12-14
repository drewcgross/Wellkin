import { ErrorCode, ruleViolationDetails } from "@wellkin/core";
import { TOO_MANY } from "../limits.ts";

/**
 * Whether a create failed because the user already keeps as many as they may (rule `too_many` on
 * `id`). Retrying can't succeed, so the UI says so instead of offering Retry.
 */
export function limitReached(failure: { code: string; details?: unknown } | null): boolean {
  if (failure?.code !== ErrorCode.RuleViolation) return false;
  const details = ruleViolationDetails.safeParse(failure.details);
  return (
    details.success &&
    details.data.violations.some(({ field, rule }) => field === "id" && rule === TOO_MANY)
  );
}
