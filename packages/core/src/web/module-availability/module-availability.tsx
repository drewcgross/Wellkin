import { createContext, type ReactNode, useContext, useMemo } from "react";

/**
 * Whether a module's server half answers right now (ADR 0002). A module registered on the web but
 * dark on the server answers every capability `unavailable`.
 */
export const Availability = {
  /** Its first read hasn't answered yet. */
  Checking: "checking",
  Available: "available",
  /** Its capabilities answer `unavailable`. */
  Dark: "dark",
} as const;
export type Availability = (typeof Availability)[keyof typeof Availability];

/** Each reporting module's availability, by module id. A module not listed is available. */
export type ModuleAvailabilities = Readonly<Record<string, Availability>>;

const AvailabilityContext = createContext<ModuleAvailabilities>({});

/**
 * Reports `module`'s availability to the frame below, alongside any reported further out. A
 * system module's frame provider renders it from one of its own reads, so the frame can hide what
 * the module adds (its My account tabs and user menu items) while it is dark.
 */
export function ModuleAvailability({
  module,
  availability,
  children,
}: {
  /** The module's id. */
  module: string;
  availability: Availability;
  children: ReactNode;
}) {
  const outer = useContext(AvailabilityContext);
  const value = useMemo(
    () => ({ ...outer, [module]: availability }),
    [outer, module, availability],
  );
  return <AvailabilityContext value={value}>{children}</AvailabilityContext>;
}

/** The availability each module reported, by module id; a module not listed is available. */
export function useModuleAvailabilities(): ModuleAvailabilities {
  return useContext(AvailabilityContext);
}
