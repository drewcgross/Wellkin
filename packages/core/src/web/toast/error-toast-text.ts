import type { ErrorCode } from "../../capability/result.ts";
import type { CoreCatalogue } from "../../text/core-catalogue.ts";
import type { TextDescriptor } from "../../text/descriptor.ts";

const FAILED = { key: "core.toast.failed" } as const;

// Field-level codes (`invalid_input`, `rule_violation`) belong inline on their fields and are
// never toasts (spec #21); they, like every code without its own copy, get the generic message.
const TOAST_TEXT: Record<ErrorCode, TextDescriptor<CoreCatalogue>> = {
  conflict: { key: "core.toast.conflict" },
  unavailable: { key: "core.toast.unavailable" },
  internal: { key: "core.toast.internal" },
  invalid_input: FAILED,
  unauthenticated: FAILED,
  forbidden: FAILED,
  not_found: FAILED,
  rule_violation: FAILED,
};

/** The toast copy for a failed mutation, from its Result error `code`. */
export function errorToastText(code: ErrorCode): TextDescriptor<CoreCatalogue> {
  return TOAST_TEXT[code];
}
