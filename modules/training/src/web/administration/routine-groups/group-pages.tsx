import { AdministratorsOnly } from "../administration-layout.tsx";
import { GroupEditorPage } from "./group-editor-page.tsx";
import { GroupList } from "./group-list.tsx";

// The Training catalogue's Routine groups tab, and the editor each group opens in (ADR 0012).

/** Every group of routines, at `/training/administration/routine-groups`. */
export function RoutineGroupsTab() {
  return <GroupList />;
}

/**
 * A new group or a stored one. It takes the whole page, outside the catalogue's name and tabs, so
 * it keeps out anyone but administrators itself.
 */
export function RoutineGroupEditorPage() {
  return (
    <AdministratorsOnly>
      <GroupEditorPage />
    </AdministratorsOnly>
  );
}
