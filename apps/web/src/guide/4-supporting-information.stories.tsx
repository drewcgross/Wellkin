// UI_COMPOSITION.md section 4, Supporting information, illustrated for the companion in
// docs/reference/ui-composition. Each story is one image: its play leaves the screen as shot.
import { ModuleHeader, SettingsCard } from "@wellkin/core/web";
import { expect, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { LAZY_LOAD_TIMEOUT_MS } from "../../../../.storybook/lazy-load.ts";
import { frameHandlers } from "../frame/app-frame.fixtures.tsx";
import { weightHandlers } from "./4-information-hierarchy.fixtures.ts";
import { BIOMETRICS_TABS } from "./biometrics.fixtures.ts";
import { GuideApp } from "./guide.fixtures.tsx";

const meta = preview.meta({
  title: "Guide/4 Information hierarchy and layout/Supporting information",
  component: GuideApp,
  parameters: { layout: "fullscreen" },
  args: { path: "/biometrics/measurements/weight" },
  beforeEach: ({ msw }) => {
    msw.use(...weightHandlers(), ...frameHandlers());
  },
});

/**
 * Weight's readings: each value carries its unit, each reading its date, and a note sits on the
 * row of the reading it describes.
 */
export const Correct = meta.story({
  play: async ({ canvas }) => {
    const detail = await canvas.findByRole(
      "region",
      { name: "Weight" },
      { timeout: LAZY_LOAD_TIMEOUT_MS },
    );
    const noted = (await within(detail).findByText("After a week away")).closest("tr");
    await expect(noted).toHaveTextContent("Feb 20");
    await expect(noted).toHaveTextContent("82.2 kg");
  },
});

/** Weight's readings as bare numbers, with what they mean gathered in a block of its own. */
function SeparateBlock() {
  return (
    <div className="flex flex-col gap-6">
      <ModuleHeader title={{ key: "modules.biometrics.name" }} tabs={BIOMETRICS_TABS} />
      <section aria-labelledby="weight" className="flex max-w-4xl flex-col gap-4">
        <h2 id="weight" className="text-3xl">
          Weight
        </h2>
        <h3 className="text-xl">Readings</h3>
        <SettingsCard>
          <ul aria-label="Readings" className="divide-border divide-y">
            {["81.6", "82.2", "82.9", "83.4"].map((value) => (
              <li key={value} className="px-4 py-3 font-semibold">
                {value}
              </li>
            ))}
          </ul>
        </SettingsCard>
        <section aria-labelledby="about" className="flex flex-col gap-1">
          <h3 id="about" className="text-xl">
            About these readings
          </h3>
          <p>Values are in kilograms, newest first.</p>
          <p>Taken on Feb 27, Feb 20, Feb 8 and Jan 9.</p>
          <p>The second reading has a note: After a week away.</p>
        </section>
      </section>
    </div>
  );
}

/**
 * Avoid: a separate block Ada must match back to what it describes. The readings are bare numbers;
 * their unit, dates and note sit in a block below, to be counted off against the list.
 */
export const AvoidSeparateBlock = meta.story({
  args: { page: <SeparateBlock /> },
  play: async ({ canvas }) => {
    const readings = await canvas.findByRole("list", { name: "Readings" });
    await expect(
      within(readings)
        .getAllByRole("listitem")
        .map((item) => item.textContent),
    ).toEqual(["81.6", "82.2", "82.9", "83.4"]);
    await expect(
      within(canvas.getByRole("region", { name: "About these readings" })).getByText(
        "Values are in kilograms, newest first.",
      ),
    ).toBeVisible();
  },
});
