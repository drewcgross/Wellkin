import { ButtonLink, type ModuleTab, ModuleHeader } from "@wellkin/core/web";
import { Plus } from "lucide-react";
import { Outlet } from "react-router";
import {
  CHECK_INS_PATH,
  MEASUREMENTS_PATH,
  OVERVIEW_PATH,
  RECORDINGS_PATH,
  TRACKING_GROUPS_PATH,
} from "./paths.ts";
import { CatalogueFilterMemory } from "./catalogue-filter-memory.tsx";
import { RecordingSheet } from "./recording-sheet.tsx";
import { useSheetLinks } from "./sheet-request.ts";
import { type BiometricsText, useBiometricsText } from "./biometrics-text.ts";

const tab = (to: string, label: BiometricsText, options: Partial<ModuleTab> = {}): ModuleTab => ({
  to,
  label,
  ...options,
});

const TABS: readonly ModuleTab[] = [
  tab(OVERVIEW_PATH, { key: "modules.biometrics.tabs.overview" }, { end: true }),
  tab(MEASUREMENTS_PATH, { key: "modules.biometrics.tabs.measurements" }),
  tab(RECORDINGS_PATH, { key: "modules.biometrics.tabs.history" }),
  tab(CHECK_INS_PATH, { key: "modules.biometrics.tabs.groups" }, { also: [TRACKING_GROUPS_PATH] }),
];

/**
 * The frame of every Biometrics page: the module's name as the h1 with the Record action beside
 * it, the tabs below, the routed page under them, and the recording sheet over it when the URL asks
 * for it. Pages start at h2. The catalogue's search and filters last across its pages.
 */
export function BiometricsLayout() {
  const record = useSheetLinks()({ mode: "empty" });
  const say = useBiometricsText();
  return (
    <div className="flex flex-col gap-6">
      <ModuleHeader
        title={{ key: "modules.biometrics.name" } satisfies BiometricsText}
        tabs={TABS}
        action={
          <ButtonLink to={record} className="shrink-0">
            <Plus aria-hidden className="size-5" />
            {say({ key: "modules.biometrics.record" })}
          </ButtonLink>
        }
      />
      <CatalogueFilterMemory>
        <Outlet />
      </CatalogueFilterMemory>
      <RecordingSheet />
    </div>
  );
}
