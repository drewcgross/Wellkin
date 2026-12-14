import { createContext, type ReactNode, useContext } from "react";
import { type Clock, systemClock } from "../../time/clock.ts";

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
