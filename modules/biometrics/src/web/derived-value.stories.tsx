import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ClientProvider, createClient } from "@wellkin/client";
import { coreCatalogue, createTextRenderer, fixedClock, formatDateAsOf } from "@wellkin/core";
import { ClockProvider, TextProvider } from "@wellkin/core/web";
import { HttpResponse, http, type HttpHandler } from "msw";
import { createMemoryRouter, RouterProvider, useLocation } from "react-router";
import { expect, userEvent, within } from "storybook/test";
import { heldResponse } from "../../../../.storybook/held-response.ts";
import preview from "../../../../.storybook/preview.tsx";
import { StoryTimeZone } from "../../../../.storybook/time-zones.ts";
import { biometricsMessages } from "../../messages.ts";
import { derivedPointsOf, derivedValueOf, measurementList, readingOf } from "../../seed.ts";
import { DerivedDetail } from "./derived-value.tsx";
import type { Prefs } from "./biometrics-text.ts";
import { isDerived } from "./display.ts";
import { StoryFormats } from "../../../../.storybook/date-time-formats.ts";

const API = "/api/capabilities";

const renderText = createTextRenderer({ bundled: { ...coreCatalogue, ...biometricsMessages } });
const measurements = measurementList().items;
const bmi = (() => {
  const found = measurements.filter(isDerived).find(({ id }) => id === "bmi");
  if (!found) throw new Error("The catalogue has no BMI");
  return found;
})();
const TIME_ZONE = StoryTimeZone.London;
const metric = { unitSystem: "metric", timeZone: TIME_ZONE, ...StoryFormats.Default } as const;

const NOW = new Date("2026-03-01T09:30:00Z");
const DAY = 24 * 60 * 60 * 1000;
const daysAgo = (days: number) => new Date(NOW.getTime() - days * DAY).toISOString();
const dateOf = (iso: string) => formatDateAsOf(new Date(iso), metric, NOW);

type Reading = ReturnType<typeof readingOf>;

/** The Biometrics read API over the user's input `readings`, calculating BMI as the server does. */
function api(readings: Reading[]): HttpHandler[] {
  return [
    http.post(`${API}/modules/biometrics/getDerivedValue`, () =>
      HttpResponse.json({ ok: true, value: derivedValueOf("bmi", ...readings) }),
    ),
    http.post(`${API}/modules/biometrics/metricValues`, () =>
      HttpResponse.json({ ok: true, value: derivedPointsOf("bmi", ...readings) }),
    ),
  ];
}

/** Where an input's link leads, stood in for by its path. */
function Elsewhere() {
  return <p>{`Opened ${useLocation().pathname}`}</p>;
}

function Detail({ prefs = metric }: { prefs?: Prefs }) {
  const router = createMemoryRouter(
    [
      {
        path: "/biometrics/measurements/bmi",
        element: <DerivedDetail measurement={bmi} prefs={prefs} measurements={measurements} />,
      },
      { path: "*", Component: Elsewhere },
    ],
    { initialEntries: ["/biometrics/measurements/bmi"] },
  );
  return (
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <ClientProvider client={createClient()}>
        <ClockProvider clock={fixedClock(NOW)}>
          <TextProvider render={renderText}>
            <RouterProvider router={router} />
          </TextProvider>
        </ClockProvider>
      </ClientProvider>
    </QueryClientProvider>
  );
}

const meta = preview.meta({ title: "Biometrics/Derived value", component: Detail });

const height = readingOf("height", 180, daysAgo(400));
const weights = [readingOf("weight", 84, daysAgo(40)), readingOf("weight", 81, daysAgo(3))];

/** The input's line in the list BMI is calculated from. */
const inputOf = async (canvas: ReturnType<typeof within>, measurement: string) => {
  const items = within(await canvas.findByRole("list")).getAllByRole("listitem");
  const item = items.find((candidate) => candidate.textContent?.startsWith(measurement));
  if (!item) throw new Error(`No input ${measurement}`);
  return item;
};

// Every input has a reading: the value, the value of each input it came from, then the change, chart
// and facts of the range, as for a recorded measurement.
export const Available = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...api([height, ...weights]));
  },
  play: async ({ canvas }) => {
    const value = (await canvas.findByText("25.0")).closest("p");
    // BMI is shown bare, with no unit.
    await expect(value?.textContent).toBe("25.0");
    await expect(value).toBeVisible();
    await expect(await inputOf(canvas, "Weight")).toHaveTextContent(/^Weight 81\.0 kg$/);
    await expect(await inputOf(canvas, "Height")).toHaveTextContent(/^Height 180\.0 cm$/);
    await expect(await canvas.findByRole("region", { name: "BMI over time" })).toBeVisible();
    await expect(
      await canvas.findByText(`\u22120.9 since ${dateOf(weights[0]?.takenAt ?? "")}`),
    ).toBeVisible();
    await expect(canvas.getAllByRole("definition")[1]).toHaveTextContent(
      `25.0 on ${dateOf(weights[1]?.takenAt ?? "")}`,
    );
  },
});

// Height has no reading: Unavailable, never zero, naming what's missing; no change and no chart.
export const Unavailable = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...api(weights));
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("Unavailable")).toBeVisible();
    await expect(await inputOf(canvas, "Height")).toHaveTextContent(/^Height: no readings yet$/);
    await expect(await inputOf(canvas, "Weight")).toHaveTextContent(/^Weight 81\.0 kg$/);
    // No value of BMI's own: shown bare, it would be a lone number.
    await expect(canvas.queryByText(/^\d+\.\d$/)).toBeNull();
    // A missing input still leads to its measurement, where its first reading can be recorded.
    await expect(canvas.getByRole("link", { name: "Height" })).toHaveAttribute(
      "href",
      "/biometrics/measurements/height",
    );
    await expect(canvas.queryByRole("region", { name: "BMI over time" })).toBeNull();
    await expect(canvas.queryByText(/ since /)).toBeNull();
  },
});

// Imperial: each input in the user's units, as they'd enter it, though BMI stays kg/m².
export const Imperial = meta.story({
  args: { prefs: { unitSystem: "imperial", timeZone: TIME_ZONE, ...StoryFormats.Default } },
  beforeEach: ({ msw }) => {
    msw.use(...api([height, ...weights]));
  },
  play: async ({ canvas }) => {
    await expect(await inputOf(canvas, "Weight")).toHaveTextContent(/^Weight 178\.6 lb$/);
    await expect(await inputOf(canvas, "Height")).toHaveTextContent(/^Height 70\.75 in$/);
  },
});

// Each input leads to its measurement; the link is named for the measurement, its value beside it.
export const InputsLinkToTheirMeasurement = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...api([height, ...weights]));
  },
  play: async ({ canvas }) => {
    const weight = await canvas.findByRole("link", { name: "Weight" });
    await expect(weight).toHaveAttribute("href", "/biometrics/measurements/weight");
    await expect(canvas.getByRole("link", { name: "Height" })).toHaveAttribute(
      "href",
      "/biometrics/measurements/height",
    );
    await userEvent.click(weight);
    await expect(await canvas.findByText("Opened /biometrics/measurements/weight")).toBeVisible();
  },
});

/** Loading's and LoadFailed's derived value, held until the play releases it. */
const derivedRead = heldResponse();

// While the value loads: nothing for the first moment so a fast load never flashes, then the
// shared loading spinner where the summary goes, never Unavailable; the value replaces it.
export const Loading = meta.story({
  beforeEach: ({ msw }) => {
    derivedRead.hold();
    msw.use(
      // Answers nothing once released, so the request falls through to the API's own answer.
      http.post(`${API}/modules/biometrics/getDerivedValue`, async () => {
        await derivedRead.arrived();
      }),
      ...api([height, ...weights]),
    );
  },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("status")).toBeNull();
    await expect(await canvas.findByRole("status", { name: "Loading" })).toBeVisible();
    await expect(canvas.queryByText("Unavailable")).toBeNull();

    derivedRead.release();
    await expect(await canvas.findByText("25.0")).toBeVisible();
    await expect(canvas.queryByRole("status")).toBeNull();
  },
});

// The value fails to load: say so where the summary goes, with Try again, so a failure never
// reads as Unavailable. While it tries again the loading spinner shows instead.
export const LoadFailed = meta.story({
  beforeEach: ({ msw }) => {
    let attempts = 0;
    derivedRead.hold();
    msw.use(
      http.post(`${API}/modules/biometrics/getDerivedValue`, async () => {
        attempts += 1;
        if (attempts === 1) {
          return HttpResponse.json(
            { ok: false, error: { code: "internal", message: "Failed" } },
            { status: 500 },
          );
        }
        await derivedRead.arrived();
        return undefined;
      }),
      ...api([height, ...weights]),
    );
  },
  play: async ({ canvas }) => {
    const alert = await canvas.findByRole("alert");
    await expect(alert).toHaveTextContent("Couldn't load the calculated value. Your data is safe.");
    await expect(canvas.queryByText("Unavailable")).toBeNull();
    await userEvent.click(within(alert).getByRole("button", { name: "Try again" }));
    await expect(await canvas.findByRole("status", { name: "Loading" })).toBeVisible();
    await expect(canvas.queryByRole("alert")).toBeNull();

    derivedRead.release();
    await expect(await canvas.findByText("25.0")).toBeVisible();
    await expect(canvas.queryByRole("alert")).toBeNull();
  },
});
