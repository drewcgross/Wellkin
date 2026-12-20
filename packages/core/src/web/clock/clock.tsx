import { createContext, type ReactNode, useContext } from "react";
import { type Clock, systemClock } from "../../time/clock.ts";
import { type DateDisplay, formatDateAsOf } from "../../time/date-time-format.ts";

// The system clock without a provider, so a component renders in isolation; the SPA still
// supplies it explicitly and stories supply a fixed clock.
const ClockContext = createContext<Clock>(systemClock);

/** Supplies the clock every component below it reads "now" from (CODING_STANDARDS: Inject the clock). */
export function ClockProvider({ clock, children }: { clock: Clock; children: ReactNode }) {
  return <ClockContext value={clock}>{children}</ClockContext>;
}

/** Returns the injected clock. Read `now()` in handlers and render, never `systemClock`. */
export function useClock(): Clock {
  return useContext(ClockContext);
}

/**
 * Writes a date as COPY_VOICE.md's Dates asks, on the user's calendar and in their date format:
 * "Mar 1" this year, "Mar 1, 2025" in another, the current year judged by the injected clock.
 */
export function useDateAsOf(prefs: DateDisplay): (instant: string | Date) => string {
  const now = useClock().now();
  return (instant) => formatDateAsOf(new Date(instant), prefs, now);
}
