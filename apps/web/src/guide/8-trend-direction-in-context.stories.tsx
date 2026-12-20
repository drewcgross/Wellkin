// UI_COMPOSITION_BEHAVIOUR.md section 8, Trend direction in context, illustrated for the companion
// in docs/reference/ui-composition. Each story is one image: its play leaves the screen as shot.
import { DashboardCards, ModuleHeader } from "@wellkin/core/web";
import { ArrowDown, ArrowUp } from "lucide-react";
import { expect, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { LAZY_LOAD_TIMEOUT_MS } from "../../../../.storybook/lazy-load.ts";
import { frameHandlers } from "../frame/app-frame.fixtures.tsx";
import { BIOMETRICS_TABS } from "./4-information-hierarchy.fixtures.ts";
import { readingsHandlers } from "./8-wellkin-specific.fixtures.ts";
import { GuideApp } from "./guide.fixtures.tsx";

const meta = preview.meta({
  title: "Guide/8 Wellkin-specific patterns/Trend direction in context",
  component: GuideApp,
  parameters: { layout: "fullscreen" },
  args: { path: "/biometrics" },
  beforeEach: ({ msw }) => {
    msw.use(...readingsHandlers(), ...frameHandlers());
  },
});

/**
 * Overview's cards: Weight falling and Waist rising, each change as its direction and amount in the
 * same muted text, with no colour, arrow or verdict.
 */
export const Correct = meta.story({
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByText(
        /^−1\.8 kg since Dec.4, 2025$/,
        {},
        { timeout: LAZY_LOAD_TIMEOUT_MS },
      ),
    ).toBeVisible();
    await expect(await canvas.findByText(/^\+0\.6 cm since Dec.4, 2025$/)).toBeVisible();
  },
});

/** Overview's Weight and Waist cards with each change judged as better or worse. */
function DirectionAsProgress() {
  return (
    <div className="flex flex-col gap-6">
      <ModuleHeader title={{ key: "modules.biometrics.name" }} tabs={BIOMETRICS_TABS} />
      <section aria-labelledby="measurements" className="flex max-w-5xl flex-col gap-4">
        <h2 id="measurements" className="text-2xl">
          Your measurements
        </h2>
        <DashboardCards columns={3}>
          <li className="card flex flex-col gap-1 p-4">
            <h3 className="text-text-strong text-base font-semibold">Weight</h3>
            <p className="text-text-strong text-2xl font-semibold">81.6 kg</p>
            <p className="text-success flex items-center gap-1 font-semibold">
              <ArrowDown aria-hidden className="size-4" />
              1.8 kg, improving
            </p>
          </li>
          <li className="card flex flex-col gap-1 p-4">
            <h3 className="text-text-strong text-base font-semibold">Waist</h3>
            <p className="text-text-strong text-2xl font-semibold">88.5 cm</p>
            <p className="text-error flex items-center gap-1 font-semibold">
              <ArrowUp aria-hidden className="size-4" />
              0.6 cm, getting worse
            </p>
          </li>
        </DashboardCards>
      </section>
    </div>
  );
}

/**
 * Avoid: direction called progress or regression. Ada set no goal on these, yet a fall is green
 * and "improving", a rise red and "getting worse"; and neither says over what period.
 */
export const AvoidDirectionAsProgress = meta.story({
  args: { page: <DirectionAsProgress /> },
  play: async ({ canvas }) => {
    const cards = await canvas.findByRole("region", { name: "Your measurements" });
    await expect(within(cards).getByText("1.8 kg, improving")).toBeVisible();
    await expect(within(cards).getByText("0.6 cm, getting worse")).toBeVisible();
  },
});
