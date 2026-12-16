// A measurement's page's summary copy, part of the module's catalogue (`messages.ts`).
export const measurementDetailMessages = {
  // The headline's label; the day the latest reading was taken sits across from it.
  "modules.biometrics.detail.latestReading": "Latest reading",
  // The measurement's name is the page's heading, so the label stays fixed.
  "modules.biometrics.detail.record": "Record reading",
  // Neutral: a change is stated, never judged good or bad.
  "modules.biometrics.detail.change": "{change} since {date}",
  "modules.biometrics.detail.noChange": "No change since {date}",
  // The chart's caption: the span of the readings it shows, and how many there are.
  "modules.biometrics.detail.chartCaption":
    "{span} · {count, plural, one {# reading} other {# readings}}",
  // After a First, Lowest or Highest value, for assistive technology: the chart shows the date.
  "modules.biometrics.detail.factTakenOn": "on {date}",
} as const;
