import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ClientProvider, createClient } from "@wellkin/client";
import { coreCatalogue, createTextRenderer } from "@wellkin/core";
import { ClockProvider, TextProvider } from "@wellkin/core/web";
import { HttpResponse, http } from "msw";
import { MemoryRouter } from "react-router";
import { expect, within } from "storybook/test";
import { z } from "zod";
import { heldResponse } from "../../../../.storybook/held-response.ts";
import preview from "../../../../.storybook/preview.tsx";
import { storyClock } from "../../../../.storybook/story-clock.ts";
import { StoryTimeZone } from "../../../../.storybook/time-zones.ts";
import { StoryFormats } from "../../../../.storybook/date-time-formats.ts";
import { biometricsMessages } from "../../messages.ts";
import { measurementList, metricPointsOf, readingOf, readingPage } from "../../seed.ts";
import { isRecorded } from "./display.ts";
import { MeasurementDetail } from "./measurement-detail.tsx";
import { LATEST_READING_LIMIT } from "./readings-query.ts";

const API = "/api/capabilities/modules/biometrics";
const listBody = z.object({ limit: z.number() });

const prefs = {
  unitSystem: "metric",
  timeZone: StoryTimeZone.London,
  ...StoryFormats.Default,
} as const;
const measurements = measurementList().items;
const weight = (() => {
  const found = measurements.filter(isRecorded).find(({ id }) => id === "weight");
  if (!found) throw new Error("The catalogue has no weight measurement");
  return found;
})();

const renderText = createTextRenderer({ bundled: { ...coreCatalogue, ...biometricsMessages } });

function Detail() {
  return (
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <ClientProvider client={createClient()}>
        <ClockProvider clock={storyClock}>
          <TextProvider render={renderText}>
            <MemoryRouter initialEntries={["/biometrics/measurements/weight"]}>
              <MeasurementDetail measurement={weight} measurements={measurements} prefs={prefs} />
            </MemoryRouter>
          </TextProvider>
        </ClockProvider>
      </ClientProvider>
    </QueryClientProvider>
  );
}

const reading = readingOf("weight", 81.6, "2026-02-27T08:00:00.000Z");
const ok = (value: unknown) => HttpResponse.json({ ok: true, value });

/** Which part's read is held: the summary's latest reading, or the readings table's page. */
type Part = "summary" | "readings";

/** The held part's read, waiting until the play releases it. */
const heldRead = heldResponse();

/** Weight's API with one reading, `held`'s read waiting until the play releases it. */
function api(held: Part) {
  heldRead.hold();
  return [
    http.post(`${API}/listReadings`, async ({ request }) => {
      const { limit } = listBody.parse(await request.json());
      const part: Part = limit === LATEST_READING_LIMIT ? "summary" : "readings";
      if (part === held) await heldRead.arrived();
      return ok(readingPage(reading));
    }),
    http.post(`${API}/metricValues`, () => ok(metricPointsOf(reading))),
  ];
}

const meta = preview.meta({ title: "Biometrics/Measurement detail", component: Detail });

/** The detail, and its Readings section. */
async function parts(canvas: ReturnType<typeof within>) {
  const detail = await canvas.findByRole("region", { name: "Weight" });
  const readings = within(detail).getByRole("region", { name: "Readings" });
  return { detail: within(detail), readings: within(readings) };
}

// The summary and the readings each load on their own: the readings show while the latest
// reading is still loading, the shared spinner in the summary's place.
export const ReadingsBeforeSummary = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...api("summary"));
  },
  play: async ({ canvas }) => {
    const { detail, readings } = await parts(canvas);
    await expect(detail.queryByRole("status")).toBeNull();
    await expect(await readings.findByText("81.6 kg")).toBeVisible();
    await expect(await detail.findByRole("status", { name: "Loading" })).toBeVisible();
    await expect(readings.queryByRole("status")).toBeNull();
    await expect(detail.queryByText("Latest reading")).toBeNull();

    heldRead.release();
    await expect(await detail.findByText("Latest reading")).toBeVisible();
    await expect(detail.queryByRole("status")).toBeNull();
  },
});

// The other way round: the summary shows while the readings are still loading, the shared
// spinner under the Readings heading.
export const SummaryBeforeReadings = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...api("readings"));
  },
  play: async ({ canvas }) => {
    const { detail, readings } = await parts(canvas);
    await expect(detail.queryByRole("status")).toBeNull();
    await expect(await detail.findByText("Latest reading")).toBeVisible();
    await expect(await readings.findByRole("status", { name: "Loading" })).toBeVisible();
    await expect(detail.getAllByRole("status")).toHaveLength(1);

    heldRead.release();
    await expect(await readings.findByText("81.6 kg")).toBeVisible();
    await expect(detail.queryByRole("status")).toBeNull();
  },
});
