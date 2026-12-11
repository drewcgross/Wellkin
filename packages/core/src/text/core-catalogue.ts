// English is the source of truth for core's UI text and, through `as const`, its key type.
export const coreCatalogue = {
  "core.actions.cancel": "Cancel",
  "core.actions.dismiss": "Dismiss",
  "core.actions.retry": "Retry",
  "core.home.greeting": "Hello, {displayName}",
  "core.home.welcome": "Welcome",
  "core.toast.region": "Notifications",
  "core.toast.conflict": "This changed since you opened it. Reload to see the latest version.",
  "core.toast.unavailable": "This part of Wellkin isn't available right now. Your data is safe.",
  "core.toast.internal": "Something went wrong. Nothing was saved.",
  "core.toast.failed": "Your change couldn't be saved.",
  "core.fieldErrors.invalid": "Enter a valid value.",
  "core.fieldErrors.tooSmall": "This value is below the minimum.",
  "core.fieldErrors.tooBig": "This value is above the maximum.",
  "core.fieldErrors.ruleViolation": "This value isn't allowed.",
} as const;

export type CoreCatalogue = typeof coreCatalogue;
