import { RoutineEditorPage } from "../routines/editor/routine-editor-page.tsx";
import { SystemRoutines } from "../routines/routine-scope.tsx";
import { RoutinesPage } from "../routines/routines-page.tsx";
import { AdministratorsOnly } from "./administration-layout.tsx";

// The Training catalogue's Routines tab: the users' list, page and editor, over Wellkin's system
// routines (ADR 0012).

/**
 * Routines at `/training/administration/routines/:routine?`: every system routine, those not ready
 * to use too, or one of them on its own page, to edit, retire or restore.
 */
export function SystemRoutinesTab() {
  return (
    <SystemRoutines>
      <RoutinesPage />
    </SystemRoutines>
  );
}

/**
 * The editor over a new system routine or a stored one. It takes the whole page, outside the
 * catalogue's name and tabs, so it keeps out anyone but administrators itself.
 */
export function SystemRoutineEditorPage() {
  return (
    <AdministratorsOnly>
      <SystemRoutines>
        <RoutineEditorPage />
      </SystemRoutines>
    </AdministratorsOnly>
  );
}
