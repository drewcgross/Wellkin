import { createContext, type ReactNode, useContext, useEffect, useState } from "react";

const Claims = createContext<((change: 1 | -1) => void) | null>(null);
const Recedes = createContext(false);

/**
 * Wraps a module's frame and pages, so a page with a primary action of its own can make the
 * module's main action recede: one primary action per view, and the nearer task takes it.
 */
export function ModuleActionScope({ children }: { children: ReactNode }) {
  const [claims, setClaims] = useState(0);
  return (
    <Claims value={(change) => setClaims((count) => count + change)}>
      <Recedes value={claims > 0}>{children}</Recedes>
    </Claims>
  );
}

/** The module's main action is secondary: the page shown has its own primary action. */
export const useModuleActionRecedes = () => useContext(Recedes);

/**
 * Declares, while `has` holds, that the page has its own primary action, such as a focused task's
 * submit or the chosen item's main action. Outside a `ModuleActionScope` it does nothing.
 */
export function useOwnPrimaryAction(has: boolean) {
  const claim = useContext(Claims);
  useEffect(() => {
    if (!has || claim === null) return undefined;
    claim(1);
    return () => claim(-1);
  }, [has, claim]);
}
