import { CheckInsSection } from "./check-ins-section.tsx";
import { TrackingGroupsSection } from "./tracking-groups-section.tsx";
import { useBiometricsText } from "./biometrics-text.ts";

/**
 * The Groups tab, at both `/biometrics/check-ins` and
 * `/biometrics/tracking-groups`, two lists whose items open on their own pages: check-ins, then
 * tracking groups, in one column at every width, each set a compact card. They stay apart because
 * the two are independent: a check-in is what the user records together, a tracking group what
 * they review together.
 */
export function CheckInsAndTrackingGroupsPage() {
  const say = useBiometricsText();
  return (
    <div className="flex max-w-3xl flex-col gap-10">
      {/* The current tab names the page visibly; the heading names it for navigation. */}
      <h2 className="sr-only">{say({ key: "modules.biometrics.tabs.groups" })}</h2>
      <CheckInsSection />
      <TrackingGroupsSection />
    </div>
  );
}
