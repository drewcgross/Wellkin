// The date and time formats stories pin a user to, each named for what it shows.
export const StoryFormats = {
  /** A new user's: month-first dates ("Mar 1"), a 12-hour clock, weeks from Monday. */
  Default: { dateFormat: "month-first", timeFormat: "12h", firstDayOfWeek: "monday" },
  /** Every choice unlike the default: day-first dates ("1 Mar"), a 24-hour clock, Sunday. */
  DayFirst24h: { dateFormat: "day-first", timeFormat: "24h", firstDayOfWeek: "sunday" },
} as const;
