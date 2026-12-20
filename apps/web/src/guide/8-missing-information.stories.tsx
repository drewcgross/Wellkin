// UI_COMPOSITION_BEHAVIOUR.md section 8, Missing information, illustrated for the companion in
// docs/reference/ui-composition. Each story is one image: its play leaves the screen as shot.
import { DashboardCards, ModuleHeader } from "@wellkin/core/web";
import { expect, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { LAZY_LOAD_TIMEOUT_MS } from "../../../../.storybook/lazy-load.ts";
import { frameHandlers } from "../frame/app-frame.fixtures.tsx";
import { BIOMETRICS_TABS } from "./biometrics.fixtures.ts";
import { heartAndBodyHandlers, readingsHandlers } from "./8-wellkin-specific.fixtures.ts";
import { GuideApp } from "./guide.fixtures.tsx";

const meta = preview.meta({
  title: "Guide/8 Wellkin-specific patterns/Missing information",
  component: GuideApp,
  parameters: { layout: "fullscreen" },
  args: { path: "/biometrics" },
  beforeEach: ({ msw }) => {
    msw.use(...heartAndBodyHandlers(), ...readingsHandlers(), ...frameHandlers());
  },
});

/** Overview's card for the measurement `name`, once the cards have loaded. */
const cardOf = async (canvas: ReturnType<typeof within>, name: string) =>
  (
    await canvas.findByRole("heading", { level: 3, name }, { timeout: LAZY_LOAD_TIMEOUT_MS })
  ).closest("li");

/**
 * Overview showing Ada's Heart and body tracking group, the three cases told apart in words:
 * Resting heart rate not recorded yet, BMI unavailable naming what it lacks, Height with no
 * readings yet, and Pain a recorded zero, "0 / 10".
 */
export const Correct = meta.story({
  play: async ({ canvas }) => {
    await expect(await cardOf(canvas, "Resting heart rate")).toHaveTextContent("Not recorded yet");
    const bmi = await cardOf(canvas, "BMI");
    await expect(bmi).toHaveTextContent("Unavailable");
    await expect(bmi).toHaveTextContent("Height: no readings yet");
    await expect(await cardOf(canvas, "Pain")).toHaveTextContent("0 / 10");
  },
});

/** BMI's detail: unavailable, saying which input is missing, Height with no readings yet. */
export const CorrectUnavailableSaysWhatIsMissing = meta.story({
  args: { path: "/biometrics/measurements/bmi" },
  play: async ({ canvas }) => {
    const detail = await canvas.findByRole(
      "region",
      { name: "BMI" },
      { timeout: LAZY_LOAD_TIMEOUT_MS },
    );
    await expect(await within(detail).findByText("Unavailable")).toBeVisible();
    await expect(within(detail).getByText(/no readings yet/)).toBeVisible();
  },
});

/** Ada's Heart and body tracking group with every gap filled in as zero. */
function GapsAsZero() {
  return (
    <div className="flex flex-col gap-6">
      <ModuleHeader title={{ key: "modules.biometrics.name" }} tabs={BIOMETRICS_TABS} />
      <section aria-labelledby="measurements" className="flex max-w-5xl flex-col gap-4">
        <h2 id="measurements" className="text-2xl">
          Your measurements
        </h2>
        <DashboardCards columns={3}>
          {[
            ["Weight", "81.6 kg"],
            ["Resting heart rate", "0 bpm"],
            ["BMI", "0.0"],
            ["Pain", "0 / 10"],
          ].map(([name, value]) => (
            <li key={name} className="card flex flex-col gap-1 p-4">
              <h3 className="text-text-strong text-base font-semibold">{name}</h3>
              <p className="text-text-strong text-2xl font-semibold">{value}</p>
            </li>
          ))}
        </DashboardCards>
      </section>
    </div>
  );
}

/**
 * Avoid: a gap shown as zero. Resting heart rate was never recorded and BMI lacks a height, yet
 * both read 0, just like Pain's real recorded zero, so the three can't be told apart.
 */
export const AvoidGapShownAsZero = meta.story({
  args: { page: <GapsAsZero /> },
  play: async ({ canvas }) => {
    await expect(await cardOf(canvas, "Resting heart rate")).toHaveTextContent("0 bpm");
    await expect(await cardOf(canvas, "BMI")).toHaveTextContent("0.0");
    await expect(await cardOf(canvas, "Pain")).toHaveTextContent("0 / 10");
  },
});
