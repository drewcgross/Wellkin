// UI_COMPOSITION_BEHAVIOUR.md section 8, Temporal comparisons, illustrated for the companion in
// docs/reference/ui-composition. Each story is one image: its play leaves the screen as shot.
import {
  type ChartPoint,
  type ChartScale,
  ModuleHeader,
  SettingsCard,
  TimeSeriesChart,
} from "@wellkin/core/web";
import { expect, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { StoryFormats } from "../../../../.storybook/date-time-formats.ts";
import { LAZY_LOAD_TIMEOUT_MS } from "../../../../.storybook/lazy-load.ts";
import { StoryTimeZone } from "../../../../.storybook/time-zones.ts";
import { frameHandlers } from "../frame/app-frame.fixtures.tsx";
import { BIOMETRICS_TABS } from "./4-information-hierarchy.fixtures.ts";
import { readingsHandlers } from "./8-wellkin-specific.fixtures.ts";
import { GuideApp } from "./guide.fixtures.tsx";

const meta = preview.meta({
  title: "Guide/8 Wellkin-specific patterns/Temporal comparison",
  component: GuideApp,
  parameters: { layout: "fullscreen" },
  args: { path: "/biometrics/measurements/weight" },
  beforeEach: ({ msw }) => {
    msw.use(...readingsHandlers(), ...frameHandlers());
  },
});

/**
 * Weight's detail: the change states its period ("since Dec 4", the first reading compared), and
 * the chart states the period it covers and the readings in it.
 */
export const Correct = meta.story({
  play: async ({ canvas }) => {
    const detail = await canvas.findByRole(
      "region",
      { name: "Weight" },
      { timeout: LAZY_LOAD_TIMEOUT_MS },
    );
    await expect(await within(detail).findByText(/^−1\.8 kg since Dec.4, 2025$/)).toBeVisible();
    await expect(
      await within(detail).findByText(/^Selected period: Dec.1, 2025\s*.\s*Mar.1, 2026$/),
    ).toBeVisible();
  },
});

// The same four weights the Correct story's page charts, over the same three months.
const kg: ChartScale = { unit: "kg", step: 0.1, minSpan: { value: 2, unit: "kg" } };
const weight = (value: number, takenAt: string): ChartPoint => ({
  takenAt,
  value: { value, unit: "kg" },
});
const weights = [
  weight(83.4, "2025-12-04T07:30:00.000Z"),
  weight(82.9, "2026-01-15T07:30:00.000Z"),
  weight(82.2, "2026-02-12T07:30:00.000Z"),
  weight(81.6, "2026-02-28T07:15:00.000Z"),
];

/** Weight's detail with its change, and its chart, stripped of the period they cover. */
function WithoutPeriod() {
  return (
    <div className="flex flex-col gap-6">
      <ModuleHeader title={{ key: "modules.biometrics.name" }} tabs={BIOMETRICS_TABS} />
      <section aria-labelledby="weight" className="flex flex-col gap-4">
        <h2 id="weight" className="text-3xl">
          Weight
        </h2>
        <SettingsCard>
          <div className="flex flex-col gap-4 p-6">
            <p className="text-text-strong text-5xl font-bold">81.6 kg</p>
            <p className="text-text-muted">−1.8 kg</p>
            <h3 className="text-xl">Weight over time</h3>
            <TimeSeriesChart
              points={weights}
              scale={kg}
              from={new Date("2025-12-01T00:00:00.000Z")}
              to={new Date("2026-03-01T09:30:00.000Z")}
              prefs={{ timeZone: StoryTimeZone.London, ...StoryFormats.Default }}
            />
          </div>
        </SettingsCard>
      </section>
    </div>
  );
}

/**
 * Avoid: a change that doesn't state its period. "−1.8 kg" since when? And nothing says what
 * period the chart covers or how many readings are in it.
 */
export const AvoidChangeWithoutPeriod = meta.story({
  args: { page: <WithoutPeriod /> },
  play: async ({ canvas }) => {
    const detail = await canvas.findByRole("region", { name: "Weight" });
    await expect(within(detail).getByText("−1.8 kg")).toBeVisible();
    await expect(within(detail).queryByText(/since|Selected period/)).toBeNull();
  },
});
