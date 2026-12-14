import { fixedClock } from "@wellkin/core";

/**
 * The clock stories read "now" from: the March anchor fixtures are dated around, so a page reads
 * the same whatever day the stories run. A date in 2026 is this year and drops its year; one in
 * 2025 keeps it.
 */
export const storyClock = fixedClock(new Date("2026-03-01T09:30:00Z"));
