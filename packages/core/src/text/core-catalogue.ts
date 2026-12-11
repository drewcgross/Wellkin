// English is the source of truth for core's UI text and, through `as const`, its key type.
export const coreCatalogue = {
  "core.actions.dismiss": "Dismiss",
  "core.actions.retry": "Retry",
  "core.toast.region": "Notifications",
  "core.toast.conflict": "This changed since you opened it. Reload to see the latest version.",
  "core.toast.unavailable": "This part of Wellkin isn't available right now. Your data is safe.",
  "core.toast.internal": "Something went wrong. Nothing was saved.",
  "core.toast.failed": "Your change couldn't be saved.",
} as const;

export type CoreCatalogue = typeof coreCatalogue;
