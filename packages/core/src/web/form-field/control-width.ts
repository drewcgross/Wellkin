/**
 * Widths for a control sized to what it holds, rather than to the space around it. A control
 * with no width fills its column: free text, such as a name.
 */
export const ControlWidth = {
  /** A date, a year or a number. */
  Short: "w-44 max-w-full",
  /** A choice among short options, such as a date format or a day of the week. */
  Medium: "w-56 max-w-full",
  /** A choice among long options, such as a time zone with its offset. */
  Long: "w-80 max-w-full",
} as const;

export type ControlWidth = (typeof ControlWidth)[keyof typeof ControlWidth];
