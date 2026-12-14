import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ClientProvider, createClient } from "@wellkin/client";
import { coreCatalogue, createTextRenderer } from "@wellkin/core";
import { TextProvider, Toaster, toast } from "@wellkin/core/web";
import { HttpResponse, http } from "msw";
import { createMemoryRouter, RouterProvider, useParams } from "react-router";
import { expect, userEvent, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { StoryTimeZone } from "../../../../.storybook/time-zones.ts";
import { biometricsMessages } from "../../messages.ts";
import { measureList, readingOf, recordingOf } from "../../seed.ts";
import { QuickLog } from "./quick-log.tsx";
import { RecordPage } from "./record-page.tsx";

// A scale measure's value field (spec #51): a whole number from its min to its max, its ends'
// meanings shown with it, in both the recording form and Quick log.

const API = "/api/capabilities";
const RECORD_READINGS = `${API}/modules/biometrics/recordReadings`;
const metric = { unitSystem: "metric", timeZone: StoryTimeZone.London, version: 1 } as const;
const renderText = createTextRenderer({ bundled: { ...coreCatalogue, ...biometricsMessages } });
const energy = (() => {
  const found = measureList().items.find(({ id }) => id === "energy");
  if (!found) throw new Error("The catalogue has no energy measure");
  return found;
})();

const ok = (value: unknown) => HttpResponse.json({ ok: true, value });
const saved = readingOf("energy", 7, "2026-03-01T09:30:00.000Z");

/** What the stories' API received, reset by `api` before each story. */
const sent: { recordReadings: unknown[] } = { recordReadings: [] };

function api(answerRecord?: () => Response) {
  sent.recordReadings = [];
  return [
    http.post(`${API}/modules/biometrics/listMeasures`, () => ok(measureList())),
    http.post(`${API}/core/prefs/get`, () => ok(metric)),
    http.post(RECORD_READINGS, async ({ request }) => {
      sent.recordReadings.push(await request.json());
      return answerRecord ? answerRecord() : ok(recordingOf([saved]));
    }),
  ];
}

function Providers({ children }: { children: React.ReactNode }) {
  return (
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <ClientProvider client={createClient()}>
        <TextProvider render={renderText}>
          {children}
          <Toaster />
        </TextProvider>
      </ClientProvider>
    </QueryClientProvider>
  );
}

/** Where a saved recording leads: the measure page, stood in for by its id. */
function MeasurePage() {
  return <p>{`Opened ${useParams().measure ?? ""}`}</p>;
}

function Record() {
  const router = createMemoryRouter(
    [
      { path: "/biometrics/record", Component: RecordPage },
      { path: "/biometrics/measures/:measure?", Component: MeasurePage },
    ],
    { initialEntries: ["/biometrics/record"] },
  );
  return (
    <Providers>
      <RouterProvider router={router} />
    </Providers>
  );
}

const meta = preview.meta({
  title: "Biometrics/Scale input",
  component: Record,
  beforeEach: () => () => toast.dismissAll(),
});

// A rating is a whole number on the scale: its ends' meanings are the field's description; a
// fraction or a number past an end is caught inline and nothing is sent.
export const RecordingForm = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...api());
  },
  play: async ({ canvas }) => {
    const form = await canvas.findByRole("form", { name: "New recording" });
    await userEvent.selectOptions(
      within(form).getByRole("combobox", { name: "Add a measure" }),
      "Energy",
    );
    await userEvent.click(within(form).getByRole("button", { name: "Add" }));
    const field = within(form).getByRole("textbox", { name: "Energy" });
    await expect(field).toHaveAccessibleDescription("0 = None, 10 = Very high");
    await expect(field).toHaveAttribute("inputmode", "numeric");

    for (const typed of ["6.5", "11"]) {
      await userEvent.clear(field);
      await userEvent.type(field, typed);
      await userEvent.click(within(form).getByRole("button", { name: "Save recording" }));
      await expect(field).toHaveAccessibleDescription(/Enter a whole number from 0 to 10\./);
    }
    await expect(sent.recordReadings).toEqual([]);

    await userEvent.clear(field);
    await userEvent.type(field, "7");
    await userEvent.click(within(form).getByRole("button", { name: "Save recording" }));

    await expect(await canvas.findByText("Opened energy")).toBeVisible();
    await expect(sent.recordReadings).toMatchObject([
      { readings: [{ measure: "energy", value: { value: 7, unit: "scale:0-10" } }] },
    ]);
  },
});

// Quick log rates the same way; the server's not_whole_number is shown on the field.
export const QuickLogged = meta.story({
  render: () => (
    <Providers>
      <QuickLog measure={energy} prefs={metric} />
    </Providers>
  ),
  beforeEach: ({ msw }) => {
    msw.use(
      ...api(() =>
        HttpResponse.json(
          {
            ok: false,
            error: {
              code: "rule_violation",
              message: "Failed",
              details: { violations: [{ field: "readings.0.value", rule: "not_whole_number" }] },
            },
          },
          { status: 422 },
        ),
      ),
    );
  },
  play: async ({ canvas }) => {
    const field = await canvas.findByRole("textbox", { name: "Energy" });
    await expect(field).toHaveAccessibleDescription("0 = None, 10 = Very high");

    await userEvent.type(field, "4");
    await userEvent.click(canvas.getByRole("button", { name: "Log reading" }));

    await expect(await canvas.findByText("Enter a whole number from 0 to 10.")).toBeVisible();
    await expect(sent.recordReadings).toMatchObject([
      { readings: [{ measure: "energy", value: { value: 4, unit: "scale:0-10" } }] },
    ]);
  },
});
