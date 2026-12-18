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
 * for it. Pages start at h2.
 */
export function BiometricsLayout() {
  return (
    <div className="flex flex-col gap-6">
      <ModuleHeader
        title={{ key: "modules.biometrics.name" } satisfies BiometricsText}
        tabs={TABS}
        action={<Record />}
      />
      <Outlet />
      <RecordingSheet />
    </div>
  );
}

/**
 * The module's Record, secondary on every tab: it stays where and how the user expects it, and a
 * view's own action, such as Record reading, takes the primary emphasis.
 */
function Record() {
  const record = useSheetLinks()({ mode: "empty" });
  const say = useBiometricsText();
  return (
    <ButtonLink to={record} variant="secondary" className="shrink-0">
      <Plus aria-hidden className="size-5" />
      {say({ key: "modules.biometrics.record" })}
    </ButtonLink>
  );
}
