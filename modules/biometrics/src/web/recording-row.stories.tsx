import { coreCatalogue, createTextRenderer } from "@wellkin/core";
import { Button, TextProvider } from "@wellkin/core/web";
import type { ReactNode } from "react";
import { expect, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { biometricsMessages } from "../../messages.ts";
import { measurementList, readingOf, recordingOf } from "../../seed.ts";
import { RecordingRow } from "./recording-row.tsx";
import { StoryFormats } from "../../../../.storybook/date-time-formats.ts";

const renderText = createTextRenderer({ bundled: { ...coreCatalogue, ...biometricsMessages } });
const measurements = new Map(
  measurementList().items.map((measurement) => [measurement.id, measurement]),
);
const prefs = { unitSystem: "metric", timeZone: "UTC", ...StoryFormats.Default } as const;
const WHEN = "Feb 28, 2026, 8:00 AM";

const weighIn = recordingOf([readingOf("weight", 81.64, "2026-02-28T08:00:00.000Z")]);
const measuredUp = recordingOf([
  readingOf("waist", 87.5, "2026-02-28T08:00:00.000Z", { recording: { id: "r1", version: 1 } }),
  readingOf("hips", 99, "2026-02-28T08:00:00.000Z", { recording: { id: "r1", version: 1 } }),
]);

function Row({
  recording,
  width = 640,
  action,
}: {
  recording: typeof weighIn;
  width?: number;
  action?: ReactNode;
}) {
  return (
    <TextProvider render={renderText}>
      <div style={{ width }}>
        <RecordingRow
          recording={recording}
          measurements={measurements}
          prefs={prefs}
          when={WHEN}
          action={action}
        />
      </div>
    </TextProvider>
  );
}

const meta = preview.meta({
  title: "Biometrics/Recording row",
  component: Row,
  args: { recording: weighIn },
});

const leftOf = (element: HTMLElement) => element.getBoundingClientRect().left;
const topOf = (element: HTMLElement) => element.getBoundingClientRect().top;

// One reading: its measurement leads, when follows, and the value sits at the far end.
export const Default = meta.story({
  play: async ({ canvas }) => {
    const name = canvas.getByText("Weight");
    const when = canvas.getByText(WHEN);
    const value = canvas.getByText("81.6 kg");
    await expect(leftOf(when)).toBeGreaterThan(leftOf(name));
    await expect(leftOf(value)).toBeGreaterThan(leftOf(when));
    await expect(Math.abs(topOf(value) - topOf(name))).toBeLessThan(8);
  },
});

// A line per reading; when it was collected shows once, on the first.
export const SeveralReadings = meta.story({
  args: { recording: measuredUp },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByText(WHEN)).toHaveLength(1);
    const waist = canvas.getByText("Waist");
    const hips = canvas.getByText("Hips");
    await expect(topOf(hips)).toBeGreaterThan(topOf(waist));
    await expect(canvas.getByText("87.5 cm")).toBeVisible();
    await expect(canvas.getByText("99.0 cm")).toBeVisible();
  },
});

// An action on the recording follows its values.
export const WithAction = meta.story({
  args: { action: <Button variant="link">Correct</Button> },
  play: async ({ canvas }) => {
    const correct = canvas.getByRole("button", { name: "Correct" });
    await expect(leftOf(correct)).toBeGreaterThan(leftOf(canvas.getByText("81.6 kg")));
  },
});

// In a narrow container the time drops below the measurement; the value stays on the right.
export const Narrow = meta.story({
  args: { width: 320 },
  play: async ({ canvas }) => {
    const name = canvas.getByText("Weight");
    const when = canvas.getByText(WHEN);
    await expect(topOf(when)).toBeGreaterThan(topOf(name));
    await expect(Math.abs(leftOf(when) - leftOf(name))).toBeLessThan(2);
    await expect(leftOf(canvas.getByText("81.6 kg"))).toBeGreaterThan(leftOf(name));
  },
});

// A reading of a measurement no longer in the catalogue is left out; the rest still show.
export const UnknownMeasurement = meta.story({
  args: {
    recording: recordingOf([
      readingOf("weight", 81.64, "2026-02-28T08:00:00.000Z", {
        recording: { id: "r2", version: 1 },
      }),
      { ...readingOf("waist", 87.5, "2026-02-28T08:00:00.000Z"), measurement: "gone" },
    ]),
  },
  play: async ({ canvasElement }) => {
    const row = within(canvasElement);
    await expect(row.getByText("81.6 kg")).toBeVisible();
    await expect(row.queryByText("87.5 cm")).toBeNull();
  },
});
