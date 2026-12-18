import {
  ButtonLink,
  ModuleActionScope,
  type ModuleTab,
  ModuleHeader,
  useModuleActionRecedes,
} from "@wellkin/core/web";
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
 * for it. Pages start at h2. Record recedes while the page shows a primary action of its own.
 */
export function BiometricsLayout() {
  return (
    <ModuleActionScope>
      <div className="flex flex-col gap-6">
        <ModuleHeader
          title={{ key: "modules.biometrics.name" } satisfies BiometricsText}
          tabs={TABS}
          action={<Record />}
        />
        <Outlet />
        <RecordingSheet />
      </div>
    </ModuleActionScope>
  );
}

/** The module's Record: primary, unless the page shows its own primary action. */
function Record() {
  const record = useSheetLinks()({ mode: "empty" });
  const say = useBiometricsText();
  return (
    <ButtonLink
      to={record}
      variant={useModuleActionRecedes() ? "secondary" : "primary"}
      className="shrink-0"
    >
      <Plus aria-hidden className="size-5" />
      {say({ key: "modules.biometrics.record" })}
    </ButtonLink>
  );
}
