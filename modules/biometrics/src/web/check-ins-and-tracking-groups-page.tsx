import { CheckInsSection } from "./check-ins-section.tsx";
import { TrackingGroupsSection } from "./tracking-groups-section.tsx";
import { useBiometricsText } from "./biometrics-text.ts";

/**
 * The Check-ins & tracking groups tab, at both `/biometrics/check-ins` and
 * `/biometrics/tracking-groups`. Its two sections stay apart because the two are independent: a
 * check-in is what the user records together, a tracking group what they review together.
 */
export function CheckInsAndTrackingGroupsPage() {
  const say = useBiometricsText();
  return (
    <div className="flex max-w-2xl flex-col gap-10">
      <h1 className="text-text-strong text-3xl">
        {say({ key: "modules.biometrics.tabs.checkInsAndTrackingGroups" })}
      </h1>
      <CheckInsSection />
      <div className="border-border border-t pt-10">
        <TrackingGroupsSection />
      </div>
    </div>
  );
}
