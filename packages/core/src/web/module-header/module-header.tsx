import type { ReactNode } from "react";
import type { TextDescriptor } from "../../text/translator.ts";
import { type ModuleTab, ModuleTabs } from "../module-tabs/module-tabs.tsx";
import { useFocusedTaskOpen } from "../focused-task/focused-task-context.tsx";
import { useText } from "../text/text.tsx";

export interface ModuleHeaderProps {
  /** The module's name: the page's h1, and the name of its tab bar. */
  title: TextDescriptor;
  tabs: readonly ModuleTab[];
  /** The module's main action, beside the title on every tab (Biometrics' Record). */
  action?: ReactNode;
  /** The `to` of the current tab, when the address alone can't tell (`ModuleTabs`). */
  currentTab?: string | undefined;
}

/**
 * The top of every page in a module: its name as the page's one h1 with the main action beside it,
 * and the module's tabs below across the full width. Each tab's page starts under this with its own
 * h2s, so the module and app navigation stay visibly distinct. While a focused task shows, only
 * the name stays: the action and tabs would compete with the task, whose way back and Cancel
 * lead out of it.
 */
export function ModuleHeader({ title, tabs, action, currentTab }: ModuleHeaderProps) {
  const text = useText();
  const focusedTaskOpen = useFocusedTaskOpen();
  return (
    <header className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-4xl">{text(title)}</h1>
        {!focusedTaskOpen && action}
      </div>
      {!focusedTaskOpen && <ModuleTabs label={title} tabs={tabs} current={currentTab} />}
    </header>
  );
}
