// UI_COMPOSITION_BEHAVIOUR.md section 8, Notes the user writes, illustrated for the companion in
// docs/reference/ui-composition. Each story is one image: its play leaves the screen as shot.
import { ModuleHeader, SettingsCard } from "@wellkin/core/web";
import { expect, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { LAZY_LOAD_TIMEOUT_MS } from "../../../../.storybook/lazy-load.ts";
import { frameHandlers } from "../frame/app-frame.fixtures.tsx";
import { BIOMETRICS_TABS } from "./4-information-hierarchy.fixtures.ts";
import { MORNING_NOTE, readingsHandlers, recentReadings } from "./8-wellkin-specific.fixtures.ts";
import { GuideApp } from "./guide.fixtures.tsx";

const meta = preview.meta({
  title: "Guide/8 Wellkin-specific patterns/Notes the user writes",
  component: GuideApp,
  parameters: { layout: "fullscreen" },
  args: { path: "/biometrics/recordings" },
  beforeEach: ({ msw }) => {
    msw.use(...readingsHandlers(recentReadings), ...frameHandlers());
  },
});

/** Biometrics' History: Ada's note word for word, inside the recording it describes. */
export const Correct = meta.story({
  play: async ({ canvas }) => {
    const note = await canvas.findByText(MORNING_NOTE, {}, { timeout: LAZY_LOAD_TIMEOUT_MS });
    await expect(note.closest("li")).toHaveTextContent("Weight");
  },
});

/** Ada's morning recording with her note swapped for a reading of it. */
function InterpretationForNote() {
  return (
    <div className="flex flex-col gap-6">
      <ModuleHeader title={{ key: "modules.biometrics.name" }} tabs={BIOMETRICS_TABS} />
      <section aria-labelledby="day" className="flex max-w-3xl flex-col gap-3">
        <h2 id="day" className="text-lg">
          Feb 28
        </h2>
        <SettingsCard>
          <div className="flex flex-col gap-1 p-4">
            {[
              ["Weight", "81.6 kg"],
              ["Waist", "88.5 cm"],
              ["Energy", "7 / 10"],
              ["Pain", "0 / 10"],
            ].map(([name, value]) => (
              <p key={name} className="flex justify-between">
                <span className="text-text-strong font-semibold">{name}</span>
                <span className="text-text-strong font-semibold">{value}</span>
              </p>
            ))}
            <p className="text-text-muted text-sm">Poor sleep, stress</p>
          </div>
        </SettingsCard>
      </section>
    </div>
  );
}

/**
 * Avoid: an interpretation in place of the note. Where Ada wrote "Slept badly, up twice with the
 * baby", the recording shows "Poor sleep, stress": a reading of her words, unmarked, that adds a
 * stress she never mentioned.
 */
export const AvoidInterpretationReplacingNote = meta.story({
  args: { page: <InterpretationForNote /> },
  play: async ({ canvas }) => {
    const day = await canvas.findByRole("region", { name: "Feb 28" });
    await expect(within(day).getByText("Poor sleep, stress")).toBeVisible();
    await expect(within(day).queryByText(MORNING_NOTE)).toBeNull();
  },
});
