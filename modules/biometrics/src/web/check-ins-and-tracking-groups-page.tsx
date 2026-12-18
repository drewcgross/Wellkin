import { CheckInsSection } from "./check-ins-section.tsx";
import { TrackingGroupsSection } from "./tracking-groups-section.tsx";
import { useBiometricsText } from "./biometrics-text.ts";

/**
 * The Groups tab, at both `/biometrics/check-ins` and
 * `/biometrics/tracking-groups`, two lists whose items open on their own pages: a panel of check-ins and one of tracking groups, side by side on
 * desktop and stacked on a phone. They stay apart because the two are independent: a check-in is
 * what the user records together, a tracking group what they review together.
 */
export function CheckInsAndTrackingGroupsPage() {
  const say = useBiometricsText();
  return (
    <div className="grid max-w-5xl items-start gap-6 lg:grid-cols-2">
      {/* The current tab names the page visibly; the heading names it for navigation. */}
      <h2 className="sr-only">{say({ key: "modules.biometrics.tabs.groups" })}</h2>
      <CheckInsSection />
      <TrackingGroupsSection />
    </div>
  );
}
