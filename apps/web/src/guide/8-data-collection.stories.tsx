// UI_COMPOSITION_BEHAVIOUR.md section 8, Data collection, illustrated for the companion in
// docs/reference/ui-composition. Each story is one image: its play leaves the screen as shot.
import { Button, FormField, ModuleHeader, Sheet } from "@wellkin/core/web";
import { expect, screen, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { LAZY_LOAD_TIMEOUT_MS } from "../../../../.storybook/lazy-load.ts";
import { frameHandlers } from "../frame/app-frame.fixtures.tsx";
import { BIOMETRICS_TABS } from "./4-information-hierarchy.fixtures.ts";
import { readingsHandlers } from "./8-wellkin-specific.fixtures.ts";
import { GuideApp } from "./guide.fixtures.tsx";

const meta = preview.meta({
  title: "Guide/8 Wellkin-specific patterns/Data collection",
  component: GuideApp,
  parameters: { layout: "fullscreen" },
  beforeEach: ({ msw }) => {
    msw.use(...readingsHandlers(), ...frameHandlers());
  },
});

/** The sheet Record reading opens. */
const recordingSheet = () => screen.findByRole("dialog", {}, { timeout: LAZY_LOAD_TIMEOUT_MS });

/**
 * Recording a weight: the field is blank, with Ada's latest reading beside it as a hint; the note
 * is optional and asked for only if she wants to add one.
 */
export const Correct = meta.story({
  args: { path: "/biometrics/measurements/weight?record=weight" },
  play: async () => {
    const sheet = await recordingSheet();
    const weight = await within(sheet).findByRole("textbox", { name: "Weight" });
    await expect(weight).toHaveValue("");
    await expect(await within(sheet).findByText(/81\.6 kg/)).toBeVisible();
  },
});

/** The weight sheet with Ada's latest reading put in the field as its value. */
function PreviousAsDefault() {
  return (
    <div className="flex flex-col gap-6">
      <ModuleHeader title={{ key: "modules.biometrics.name" }} tabs={BIOMETRICS_TABS} />
      <Sheet title="Weight" onClose={() => {}}>
        <div className="flex grow flex-col gap-6 px-6 py-4">
          <FormField
            label={{ key: "modules.biometrics.measurement.weight" }}
            unit="kg"
            defaultValue="81.6"
          />
          <div className="mt-auto flex flex-col gap-3">
            <Button>Save</Button>
          </div>
        </div>
      </Sheet>
    </div>
  );
}

/**
 * Avoid: the previous reading as a default. The field arrives holding Ada's last weight, 81.6 kg,
 * so pressing Save records an old value as new without her weighing herself.
 */
export const AvoidPreviousReadingAsDefault = meta.story({
  args: { path: "/biometrics/measurements/weight", page: <PreviousAsDefault /> },
  play: async () => {
    const sheet = await recordingSheet();
    await expect(within(sheet).getByRole("textbox", { name: "Weight" })).toHaveValue("81.6");
  },
});
