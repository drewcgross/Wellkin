import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ClientProvider, createClient } from "@wellkin/client";
import { coreCatalogue, createTextRenderer, fixedClock } from "@wellkin/core";
import { ClockProvider, TextProvider } from "@wellkin/core/web";
import { HttpResponse, http } from "msw";
import { expect, screen, userEvent, waitFor, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { readAloud } from "../../../../.storybook/read-aloud.ts";
import { StoryTimeZone } from "../../../../.storybook/time-zones.ts";
import { biometricsMessages } from "../../messages.ts";
import { customScaleOf, metricPointsOf, readingPage, readingUnder } from "../../seed.ts";
import { RecordedSummary } from "./measurement-summary.tsx";
import { ReadingsTable } from "./readings-table.tsx";
import { StoryFormats } from "../../../../.storybook/date-time-formats.ts";

// A custom scale whose bounds changed from 0–5 to 0–10 (spec #51, ADR 0007): the chart shows only
// readings under the current definition and says earlier ones exist; the readings list labels
// each earlier one with the scale it was rated on, and corrects it on that scale.

const renderText = createTextRenderer({ bundled: { ...coreCatalogue, ...biometricsMessages } });
const clock = fixedClock(new Date("2026-03-01T09:30:00Z"));
const prefs = {
  unitSystem: "metric",
  timeZone: StoryTimeZone.London,
  ...StoryFormats.Default,
} as const;

const SHOULDER = customScaleOf(
  "Shoulder discomfort",
  { min: 0, max: 10, lowLabel: "None", highLabel: "Worst" },
  { hasReadings: true, hasEarlierReadings: true },
);
const EARLIER = { definition: "019ca8bb-b5c0-7000-8000-0000000000e1", unit: "scale:0-5" };
const current = [
  readingUnder(SHOULDER, 7, "2026-02-26T08:00:00.000Z"),
  readingUnder(SHOULDER, 6, "2026-02-28T08:00:00.000Z"),
];
const earlier = readingUnder(SHOULDER, 4, "2026-02-10T08:00:00.000Z", EARLIER);
const newestFirst = [...current, earlier].toSorted((a, b) => b.takenAt.localeCompare(a.takenAt));

function Detail() {
  return (
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <ClientProvider client={createClient()}>
        <ClockProvider clock={clock}>
          <TextProvider render={renderText}>
            <div className="flex flex-col gap-6">
              <RecordedSummary measurement={SHOULDER} prefs={prefs} />
              <ReadingsTable measurement={SHOULDER} prefs={prefs} />
            </div>
          </TextProvider>
        </ClockProvider>
      </ClientProvider>
    </QueryClientProvider>
  );
}

const ok = (value: unknown) => HttpResponse.json({ ok: true, value });

const meta = preview.meta({
  title: "Biometrics/Earlier definition",
  component: Detail,
  beforeEach: ({ msw }) => {
    msw.use(
      http.post("/api/capabilities/modules/biometrics/listReadings", () =>
        ok(readingPage(...newestFirst)),
      ),
      // Only readings under the current definition are the measurement's values.
      http.post("/api/capabilities/modules/biometrics/metricValues", () =>
        ok(metricPointsOf(...current)),
      ),
    );
  },
});

export const Default = meta.story({
  play: async ({ canvas }) => {
    const chart = await canvas.findByRole("region", { name: "Shoulder discomfort over time" });
    await expect(
      await within(chart).findByText(/Readings from before this measurement's definition changed/),
    ).toBeVisible();

    const readings = await canvas.findByRole("region", { name: "Readings" });
    const label = await within(readings).findByText("Earlier scale, 0 to 5");
    await expect(label).toBeVisible();
    await expect(within(readings).getAllByText(/Earlier scale/)).toHaveLength(1);
    // Each value reads "N / max" on the scale it was rated on, read aloud "N out of max".
    const values = within(readings)
      .getAllByRole("cell")
      .filter((_, index) => index % 4 === 2);
    await expect(values.map((cell) => readAloud(cell))).toEqual([
      "6 out of 10",
      "7 out of 10",
      expect.stringMatching(/^4 out of 5\s*Earlier scale, 0 to 5$/),
    ]);
    await expect(within(values[2] ?? readings).getByText("4 / 5")).toBeVisible();
    await expect(
      within(readings).getByRole("button", { name: "Actions for 6 out of 10 on Feb 28" }),
    ).toBeVisible();

    // An earlier reading is corrected on the scale it was rated on.
    const row = label.closest("tr");
    if (!row) throw new Error("The earlier reading has a row");
    await userEvent.click(within(row).getByRole("button", { name: /^Actions for / }));
    await userEvent.click(await screen.findByRole("menuitem", { name: "Correct" }));
    const value = await within(readings).findByRole("textbox", { name: "Shoulder discomfort" });
    await expect(value).toHaveValue("4");
    await userEvent.clear(value);
    await userEvent.type(value, "7");
    await userEvent.click(within(readings).getByRole("button", { name: "Save" }));
    await expect(value).toHaveAccessibleDescription(/whole number from 0 to 5/);
  },
});

// Every reading is under the earlier definition: the headline shows the latest on its own scale,
// and the chart says, on every range, that it has nothing in the period.
export const OnlyEarlier = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(
      http.post("/api/capabilities/modules/biometrics/listReadings", () =>
        ok(readingPage(earlier)),
      ),
      http.post("/api/capabilities/modules/biometrics/metricValues", () => ok(metricPointsOf())),
    );
  },
  play: async ({ canvas }) => {
    const chart = await canvas.findByRole("region", { name: "Shoulder discomfort over time" });
    // The headline and the readings list each label it with the scale it was rated on.
    await waitFor(() => expect(canvas.getAllByText("Earlier scale, 0 to 5")).toHaveLength(2));
    await expect(
      within(chart).getByText(/Readings from before this measurement's definition changed/),
    ).toBeVisible();
    await expect(await within(chart).findByText("No readings in this period.")).toBeVisible();
    await userEvent.click(within(chart).getByRole("button", { name: "All" }));
    await expect(await within(chart).findByText("No readings in this period.")).toBeVisible();
    await expect(within(chart).queryByText(/^Selected period/)).toBeNull();
  },
});

// Remove names the reading as a screen reader should hear it: "4 out of 5", never "slash".
export const RemoveDescription = meta.story({
  play: async ({ canvas }) => {
    const readings = await canvas.findByRole("region", { name: "Readings" });
    await userEvent.click(
      await within(readings).findByRole("button", { name: "Actions for 4 out of 5 on Feb 10" }),
    );
    await userEvent.click(await screen.findByRole("menuitem", { name: "Remove" }));
    const dialog = await screen.findByRole("alertdialog", { name: "Remove this reading?" });
    await expect(dialog).toHaveAccessibleDescription(
      "4 out of 5 on Feb 10 is removed. This can't be undone.",
    );
    await expect(within(dialog).getByText(/^4 \/ 5 on Feb 10 is removed/)).toBeVisible();
    await userEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));
  },
});
