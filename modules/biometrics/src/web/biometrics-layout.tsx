import type { DescriptorOf } from "@wellkin/core";
import { ButtonLink, type ModuleTab, ModuleTabs, useText } from "@wellkin/core/web";
import { Plus } from "lucide-react";
import { Outlet } from "react-router";
import type { BiometricsMessages } from "../../messages.ts";
import {
  CHECK_INS_PATH,
  MEASURES_PATH,
  OVERVIEW_PATH,
  RECORDINGS_PATH,
  TRACKING_GROUPS_PATH,
} from "./paths.ts";
import { RecordingSheet } from "./recording-sheet.tsx";
import { useSheetLink } from "./sheet-request.ts";

type BiometricsText = DescriptorOf<BiometricsMessages>;

const tab = (to: string, label: BiometricsText, options: Partial<ModuleTab> = {}): ModuleTab => ({
  to,
  label,
  ...options,
});

const TABS: readonly ModuleTab[] = [
  tab(OVERVIEW_PATH, { key: "modules.biometrics.tabs.overview" }, { end: true }),
  tab(MEASURES_PATH, { key: "modules.biometrics.tabs.measures" }),
  tab(RECORDINGS_PATH, { key: "modules.biometrics.tabs.recordings" }),
  tab(
    CHECK_INS_PATH,
    { key: "modules.biometrics.tabs.checkInsAndTrackingGroups" },
    { also: [TRACKING_GROUPS_PATH] },
  ),
];

/**
 * The frame of every Biometrics page: the module's tabs and the Record action, with the routed
 * page below and the recording sheet over it when the URL asks for it. The page supplies its own
 * h1.
 */
export function BiometricsLayout() {
  const text = useText();
  const record = useSheetLink({ mode: "empty" });
  const say = (descriptor: BiometricsText) => text(descriptor);
  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-end gap-4">
        <div className="min-w-0 flex-1">
          <ModuleTabs
            label={{ key: "modules.biometrics.name" } satisfies BiometricsText}
            tabs={TABS}
          />
        </div>
        <ButtonLink to={record} className="mb-1 shrink-0">
          <Plus aria-hidden className="size-5" />
          {say({ key: "modules.biometrics.record" })}
        </ButtonLink>
      </div>
      <Outlet />
      <RecordingSheet />
    </div>
  );
}
