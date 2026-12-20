// UI_COMPOSITION_BEHAVIOUR.md section 8, Measurement presentation, illustrated for the companion in
// docs/reference/ui-composition. Each story is one image: its play leaves the screen as shot.
import { ModuleHeader, SettingsCard } from "@wellkin/core/web";
import { expect, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { LAZY_LOAD_TIMEOUT_MS } from "../../../../.storybook/lazy-load.ts";
import { frameHandlers } from "../frame/app-frame.fixtures.tsx";
import { BIOMETRICS_TABS } from "./4-information-hierarchy.fixtures.ts";
import { readingsHandlers, recentReadings } from "./8-wellkin-specific.fixtures.ts";
import { GuideApp } from "./guide.fixtures.tsx";

// Without the note, which "Notes the user writes" shows: here only the values are in view.
const withoutNotes = recentReadings.map((reading) => ({ ...reading, note: null }));

const meta = preview.meta({
  title: "Guide/8 Wellkin-specific patterns/Measurement presentation",
  component: GuideApp,
  parameters: { layout: "fullscreen" },
  args: { path: "/biometrics/recordings" },
  beforeEach: ({ msw }) => {
    msw.use(...readingsHandlers(withoutNotes), ...frameHandlers());
  },
});

/**
 * Biometrics' History: each recording with when it was taken, each value with its unit in Ada's
 * unit system, Energy on its scale as "7 / 10", and her push-ups, a count, bare.
 */
export const Correct = meta.story({
  play: async ({ canvas }) => {
    const heading = await canvas.findByRole(
      "heading",
      { name: "Feb 28" },
      { timeout: LAZY_LOAD_TIMEOUT_MS },
    );
    await expect(heading).toBeVisible();
    await expect(canvas.getByText("81.6 kg")).toBeVisible();
    await expect(canvas.getByText("7 / 10")).toBeVisible();
    await expect(canvas.getByText("25")).toBeVisible();
  },
});

/** Weight's readings in a table whose column heading gives their unit once, "Weight (kg)". */
function SharedLabel() {
  return (
    <div className="flex flex-col gap-6">
      <ModuleHeader title={{ key: "modules.biometrics.name" }} tabs={BIOMETRICS_TABS} />
      <section aria-labelledby="weight" className="flex max-w-xl flex-col gap-4">
        <h2 id="weight" className="text-3xl">
          Weight
        </h2>
        <SettingsCard>
          <table className="w-full">
            <thead>
              <tr className="border-border border-b">
                <th scope="col" className="text-text-muted px-4 py-3 text-start font-semibold">
                  Date
                </th>
                <th scope="col" className="text-text-muted px-4 py-3 text-end font-semibold">
                  Weight (kg)
                </th>
              </tr>
            </thead>
            <tbody className="divide-border divide-y">
              {[
                ["Feb 28", "81.6"],
                ["Feb 12", "82.2"],
                ["Jan 15", "82.9"],
                ["Dec 4, 2025", "83.4"],
              ].map(([date, value]) => (
                <tr key={date}>
                  <td className="px-4 py-3">{date}</td>
                  <td className="px-4 py-3 text-end font-semibold tabular-nums">{value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </SettingsCard>
      </section>
    </div>
  );
}

/**
 * Grouped values under a shared label: the column heading "Weight (kg)" gives the unit, so each
 * value beneath it can stand as a number. Drawn from core components: no screen groups readings
 * this way yet.
 */
export const CorrectSharedLabel = meta.story({
  args: { path: "/biometrics/measurements/weight", page: <SharedLabel /> },
  play: async ({ canvas }) => {
    const table = await canvas.findByRole("table");
    await expect(within(table).getByRole("columnheader", { name: "Weight (kg)" })).toBeVisible();
    await expect(within(table).getByRole("row", { name: "Feb 28 81.6" })).toBeVisible();
  },
});

/** Ada's last two recordings as bare values: no unit, no scale's range, no time. */
function WithoutUnitOrTime() {
  return (
    <div className="flex flex-col gap-6">
      <ModuleHeader title={{ key: "modules.biometrics.name" }} tabs={BIOMETRICS_TABS} />
      <section aria-labelledby="recent" className="flex max-w-3xl flex-col gap-4">
        <h2 id="recent" className="text-xl">
          Recent
        </h2>
        <SettingsCard>
          <ul aria-label="Readings" className="divide-border divide-y">
            {[
              ["Weight", "81.6"],
              ["Waist", "88.5"],
              ["Energy", "7"],
              ["Pain", "0"],
              ["Push-ups", "25"],
            ].map(([name, value]) => (
              <li key={name} className="flex justify-between px-4 py-3">
                <span className="text-text-strong font-semibold">{name}</span>
                <span className="font-semibold tabular-nums">{value}</span>
              </li>
            ))}
          </ul>
        </SettingsCard>
      </section>
    </div>
  );
}

/**
 * Avoid: a value without its unit or when it was recorded. "81.6" could be kilograms or pounds,
 * "7" says nothing of its scale's top, and nothing says when any of them was taken.
 */
export const AvoidValueWithoutUnitOrTime = meta.story({
  args: { page: <WithoutUnitOrTime /> },
  play: async ({ canvas }) => {
    const readings = await canvas.findByRole("list", { name: "Readings" });
    await expect(
      within(readings)
        .getAllByRole("listitem")
        .map((item) => item.textContent),
    ).toEqual(["Weight81.6", "Waist88.5", "Energy7", "Pain0", "Push-ups25"]);
  },
});
