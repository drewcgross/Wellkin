import type { TextDescriptor } from "../../text/descriptor.ts";
import type { CoreCatalogue } from "../../text/core-catalogue.ts";

/**
 * The toast copy for a failed mutation, from its Result error `code`. Field-level codes
 * (`invalid_input`, `rule_violation`) belong inline on their fields and are never toasts (spec #21);
 * any code without its own copy gets the generic "couldn't be saved" message.
 */
export function errorToastText(code: string): TextDescriptor<CoreCatalogue> {
  switch (code) {
    case "conflict":
      return { key: "core.toast.conflict" };
    case "unavailable":
      return { key: "core.toast.unavailable" };
    case "internal":
      return { key: "core.toast.internal" };
    default:
      return { key: "core.toast.failed" };
  }
}
