// English is the source of truth for core's UI text and, through `as const`, its key type.
export const coreCatalogue = {
  "core.actions.cancel": "Cancel",
  "core.actions.dismiss": "Dismiss",
  "core.fieldErrors.invalid": "Enter a valid value.",
  "core.fieldErrors.tooSmall": "This value is below the minimum.",
  "core.fieldErrors.tooBig": "This value is above the maximum.",
  "core.fieldErrors.ruleViolation": "This value isn't allowed.",
} as const;
