// A measurement's page's summary copy, part of the module's catalogue (`messages.ts`).
export const measurementDetailMessages = {
  // The headline's label; the day the latest reading was taken sits across from it.
  "modules.biometrics.detail.latestReading": "Latest reading",
  // In the summary's place when the latest reading can't be read; Try again follows.
  "modules.biometrics.detail.latestFailed": "Couldn't load the latest reading. Your data is safe.",
  // In a derived measurement's summary's place when its value can't be read; Try again follows.
  "modules.biometrics.detail.valueFailed": "Couldn't load the calculated value. Your data is safe.",
  // The measurement's name is the page's heading, so the label stays fixed.
  "modules.biometrics.detail.record": "Record reading",
  // Neutral: a change is stated, never judged good or bad.
  "modules.biometrics.detail.change": "{change} since {date}",
  "modules.biometrics.detail.noChange": "No change since {date}",
  // A percentage's change: in points, as "+0.4%" would read as a relative change.
  "modules.biometrics.detail.changePoints": "{change} points since {date}",
} as const;
