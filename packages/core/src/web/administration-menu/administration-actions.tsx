import { createContext, type ReactNode, useContext, useMemo } from "react";

type Actions = Readonly<Record<string, () => void>>;

const ActionsContext = createContext<Actions>({});

/**
 * Offers administration actions (`AdministrationItem.action`) to the frame below, alongside any
 * offered further out. A system module's frame provider renders it with the actions available on
 * the current page; an action left out isn't listed in the Administration menu.
 */
export function AdministrationActions({
  actions,
  children,
}: {
  actions: Actions;
  children: ReactNode;
}) {
  const outer = useContext(ActionsContext);
  const value = useMemo(() => ({ ...outer, ...actions }), [outer, actions]);
  return <ActionsContext value={value}>{children}</ActionsContext>;
}

/** The administration actions available here, by name. */
export function useAdministrationActions(): Actions {
  return useContext(ActionsContext);
}
