// Public entrypoint (@wellkin/biometrics/messages): the module's UI text, shared by its server
// and web manifests. English is the source of truth and, through `as const`, the key type.
export const biometricsMessages = {
  "modules.biometrics.name": "Biometrics",
  "modules.biometrics.measures": "Measures",
  "modules.biometrics.measure.weight": "Weight",
  "modules.biometrics.measure.body-fat": "Body fat",
  "modules.biometrics.measure.waist": "Waist",
  "modules.biometrics.latest": "Latest, {date}",
  "modules.biometrics.noReadings": "No readings yet",
  "modules.biometrics.overTime.title": "Over time",
  "modules.biometrics.overTime.empty": "Log a reading with Quick log to start seeing it over time.",
  "modules.biometrics.overTime.failed": "Couldn't load the chart.",
  "modules.biometrics.readings.title": "Readings",
  "modules.biometrics.readings.empty": "Readings you log with Quick log appear here.",
  "modules.biometrics.readings.showEarlier": "Show earlier days",
  "modules.biometrics.readings.loadFailed": "Couldn't load readings. Your data is safe.",
  "modules.biometrics.quickLog.title": "Quick log",
  "modules.biometrics.quickLog.now": "Now (set a different time)",
  "modules.biometrics.quickLog.setTime": "Set date and time",
  "modules.biometrics.quickLog.date": "Date",
  "modules.biometrics.quickLog.time": "Time (optional)",
  "modules.biometrics.quickLog.note": "Note (optional)",
  "modules.biometrics.quickLog.submit": "Log reading",
  "modules.biometrics.quickLog.saved": "Saved",
  "modules.biometrics.quickLog.logged": "Reading logged",
  "modules.biometrics.quickLog.enterNumber": "Enter a number.",
  "modules.biometrics.quickLog.enterDate": "Enter a date.",
  "modules.biometrics.quickLog.outsideLimits": "Enter a value from {min} to {max}.",
  "modules.biometrics.quickLog.inFuture": "This time is in the future.",
  "modules.biometrics.quickLog.noteTooLong": "Keep the note to 500 characters or fewer.",
} as const;

export type BiometricsMessages = typeof biometricsMessages;
