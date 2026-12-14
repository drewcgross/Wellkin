// The timezones stories pin a user to, each named for the edge it exposes. Stories pick one of
// these, never a literal (lint: wellkin/story-time-zone), so a reader sees why it was chosen.
export const StoryTimeZone = {
  /**
   * UTC+5:45 with no DST: a fixed offset label, a non-whole-hour offset that exposes
   * hour-rounding bugs, a zone no test machine is likely to be in, and one where 20:00 UTC is
   * already the next calendar day.
   */
  Kathmandu: "Asia/Kathmandu",
  /** UTC+0 in winter: at the March anchor, dates and times read as they do in UTC. */
  London: "Europe/London",
  /** UTC−3:30 with DST: a negative half-hour offset, the Edge persona's zone. */
  StJohns: "America/St_Johns",
  /** UTC+13 in March, across the date line from UTC: a second zone to switch to. */
  Auckland: "Pacific/Auckland",
} as const;
