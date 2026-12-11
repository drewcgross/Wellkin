import { z } from "zod";
import { ErrorCode } from "../../capability/result.ts";
import { ruleViolationDetails } from "../../capability/rule-violation.ts";
import type { coreCatalogue } from "../../text/core-catalogue.ts";
import type { DescriptorOf, TextDescriptor } from "../../text/translator.ts";

/** A validation issue as Zod reports it, client-side or in an `invalid_input` failure's details. */
export interface FieldIssue {
  code: string;
  path: readonly PropertyKey[];
}

/** The error to show inline on each field, keyed by the field's dotted path. */
export type FieldErrors = Readonly<Partial<Record<string, TextDescriptor>>>;

type CoreDescriptor = DescriptorOf<typeof coreCatalogue>;

const INVALID: CoreDescriptor = { key: "core.fieldErrors.invalid" };
const RULE_VIOLATION: CoreDescriptor = { key: "core.fieldErrors.ruleViolation" };
const DEFAULT_BY_CODE: Readonly<Partial<Record<string, CoreDescriptor>>> = {
  too_small: { key: "core.fieldErrors.tooSmall" },
  too_big: { key: "core.fieldErrors.tooBig" },
};

/**
 * A form's own copy, by field then by issue code or rule, where the core default is too vague
 * (e.g. limits formatted in the user's units). Build it at render time, so values are current.
 */
export type FieldErrorMessages = Readonly<
  Partial<Record<string, Readonly<Partial<Record<string, TextDescriptor>>>>>
>;

/** Maps Zod issues to field errors per code and field. The first issue on a field wins. */
export function fieldErrorsFromIssues(
  issues: readonly FieldIssue[],
  messages: FieldErrorMessages = {},
): FieldErrors {
  const errors: Record<string, TextDescriptor> = {};
  for (const issue of issues) {
    const field = issue.path.map(String).join(".");
    errors[field] ??= messages[field]?.[issue.code] ?? DEFAULT_BY_CODE[issue.code] ?? INVALID;
  }
  return errors;
}

// The issue fields the dispatcher keeps in `invalid_input` details.
const invalidInputDetails = z.object({
  issues: z.array(z.object({ code: z.string(), path: z.array(z.union([z.string(), z.number()])) })),
});

/**
 * Maps a failed capability Result to field errors: Zod issues from `invalid_input`, broken rules
 * from `rule_violation`. Other codes, and details that do not parse, are not about fields and
 * map to none; the caller reports those another way (a toast).
 */
export function fieldErrorsFromFailure(
  failure: { code: string; message: string; details?: unknown },
  messages: FieldErrorMessages = {},
): FieldErrors {
  if (failure.code === ErrorCode.InvalidInput) {
    const details = invalidInputDetails.safeParse(failure.details);
    return details.success ? fieldErrorsFromIssues(details.data.issues, messages) : {};
  }
  if (failure.code === ErrorCode.RuleViolation) {
    const details = ruleViolationDetails.safeParse(failure.details);
    if (!details.success) return {};
    const errors: Record<string, TextDescriptor> = {};
    for (const { field, rule } of details.data.violations) {
      errors[field] ??= messages[field]?.[rule] ?? RULE_VIOLATION;
    }
    return errors;
  }
  return {};
}
