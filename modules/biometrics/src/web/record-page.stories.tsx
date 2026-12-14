import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ClientProvider, createClient } from "@wellkin/client";
import { coreCatalogue, createTextRenderer } from "@wellkin/core";
import { TextProvider, Toaster, toast } from "@wellkin/core/web";
import { HttpResponse, http } from "msw";
import { createMemoryRouter, RouterProvider, useParams } from "react-router";
import { expect, userEvent, waitFor, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { StoryTimeZone } from "../../../../.storybook/time-zones.ts";
import { biometricsMessages } from "../../messages.ts";
import { measureList, readingOf, recordingOf } from "../../seed.ts";
import { RecordPage } from "./record-page.tsx";

const API = "/api/capabilities";
const LIST_MEASURES = `${API}/modules/biometrics/listMeasures`;
const RECORD_READINGS = `${API}/modules/biometrics/recordReadings`;
const PREFS_GET = `${API}/core/prefs/get`;

const metric = { unitSystem: "metric", timeZone: StoryTimeZone.Kathmandu, version: 1 } as const;

const renderText = createTextRenderer({ bundled: { ...coreCatalogue, ...biometricsMessages } });

/** Where a saved recording leads: the measure page, stood in for by its id. */
function MeasurePage() {
  return <p>{`Opened ${useParams().measure ?? ""}`}</p>;
}

function RoutedRecordPage() {
  const router = createMemoryRouter(
    [
      { path: "/biometrics/record", Component: RecordPage },
      { path: "/biometrics/measures/:measure?", Component: MeasurePage },
    ],
    { initialEntries: ["/biometrics/record"] },
  );
  return (
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <ClientProvider client={createClient()}>
        <TextProvider render={renderText}>
          <RouterProvider router={router} />
          <Toaster />
        </TextProvider>
      </ClientProvider>
    </QueryClientProvider>
  );
}

const UUID_V7 = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

const ok = (value: unknown) => HttpResponse.json({ ok: true, value });
const failure = (code: string, status: number, details?: unknown) =>
  HttpResponse.json({ ok: false, error: { code, message: "Failed", details } }, { status });
const toastRegion = () => within(document.body).getByRole("region", { name: /Notifications/ });

// What the fake answers a recording with; the page only follows its first reading's measure.
const saved = readingOf("weight", 81.6, "2026-03-01T09:30:00.000Z");

/** What the stories' API received, reset by `api` before each story. */
const sent: { recordReadings: unknown[] } = { recordReadings: [] };

function api(answerRecord?: () => Response | Promise<Response>) {
  sent.recordReadings = [];
  return [
    http.post(LIST_MEASURES, () => ok(measureList())),
    http.post(PREFS_GET, () => ok(metric)),
    http.post(RECORD_READINGS, async ({ request }) => {
      sent.recordReadings.push(await request.json());
      return answerRecord ? answerRecord() : ok(recordingOf([saved]));
    }),
  ];
}

const meta = preview.meta({
  title: "Biometrics/Record",
  component: RoutedRecordPage,
  beforeEach: () => () => toast.dismissAll(),
});

// The form opens with no measures: the user adds the ones they want. Saving an empty form says
// a value is needed and sends nothing.
export const Empty = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...api());
  },
  play: async ({ canvas }) => {
    const form = await canvas.findByRole("form", { name: "New recording" });
    await expect(within(form).queryAllByRole("textbox", { name: /Weight|Body fat|Waist/ })).toEqual(
      [],
    );
    await expect(within(form).getByRole("combobox", { name: "Add a measure" })).toBeVisible();

    await userEvent.click(within(form).getByRole("button", { name: "Save recording" }));

    await expect(within(form).getByRole("group", { name: "Measures" })).toHaveAccessibleDescription(
      /Enter at least one value\./,
    );
    await expect(sent.recordReadings).toEqual([]);
  },
});

async function addMeasure(form: HTMLElement, name: string) {
  await userEvent.selectOptions(
    within(form).getByRole("combobox", { name: "Add a measure" }),
    name,
  );
  await userEvent.click(within(form).getByRole("button", { name: "Add" }));
}

// Measures are added and removed freely; only the filled-in values are sent, as one recording
// with one time and one note, each value in the user's unit. Saved, it opens the first measure.
export const Partial = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...api());
  },
  play: async ({ canvas }) => {
    const form = await canvas.findByRole("form", { name: "New recording" });
    await addMeasure(form, "Weight");
    const weight = within(form).getByRole("textbox", { name: "Weight" });
    await expect(weight).toHaveFocus();
    await addMeasure(form, "Body fat");
    await addMeasure(form, "Waist");
    // A measure already in the form is no longer offered.
    const picker = within(form).getByRole("combobox", { name: "Add a measure" });
    await expect(within(picker).queryByRole("option", { name: "Waist" })).toBeNull();
    await userEvent.click(within(form).getByRole("button", { name: "Remove Body fat" }));
    await expect(within(form).queryByRole("textbox", { name: "Body fat" })).toBeNull();
    await addMeasure(form, "Body fat");

    await userEvent.type(weight, "81.6");
    await userEvent.type(within(form).getByRole("textbox", { name: "Body fat" }), "22.5");
    // Waist stays blank: it is not recorded.
    await userEvent.type(within(form).getByRole("textbox", { name: "Note (optional)" }), "Fasted");
    await userEvent.click(within(form).getByRole("button", { name: "Save recording" }));

    await expect(await canvas.findByText("Opened weight")).toBeVisible();
    await within(toastRegion()).findByText("Recording saved");
    await expect(sent.recordReadings).toEqual([
      {
        id: expect.stringMatching(UUID_V7),
        takenAt: expect.any(String),
        note: "Fasted",
        readings: [
          {
            id: expect.stringMatching(UUID_V7),
            measure: "weight",
            value: { value: 81.6, unit: "kg" },
          },
          {
            id: expect.stringMatching(UUID_V7),
            measure: "body-fat",
            value: { value: 22.5, unit: "percent" },
          },
        ],
      },
    ]);
  },
});

// A value outside its measure's limits is caught inline on that measure and nothing is sent; a
// rule the server reports on a reading is shown on that reading's measure, never as a toast.
export const FieldErrors = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(
      ...api(() =>
        failure("rule_violation", 422, {
          violations: [
            { field: "readings.1.value", rule: "outside_limits" },
            { field: "takenAt", rule: "in_future" },
          ],
        }),
      ),
    );
  },
  play: async ({ canvas }) => {
    const form = await canvas.findByRole("form", { name: "New recording" });
    await addMeasure(form, "Weight");
    await addMeasure(form, "Waist");
    const weight = within(form).getByRole("textbox", { name: "Weight" });
    const waist = within(form).getByRole("textbox", { name: "Waist" });
    await userEvent.type(weight, "1000");
    await userEvent.type(waist, "80");
    await userEvent.click(within(form).getByRole("button", { name: "Save recording" }));

    await expect(weight).toHaveAccessibleDescription("Enter a value from 20.0 kg to 400.0 kg.");
    await expect(waist).not.toHaveAttribute("aria-invalid");
    await expect(sent.recordReadings).toEqual([]);

    await userEvent.clear(weight);
    await userEvent.type(weight, "81.6");
    await userEvent.click(
      within(form).getByRole("checkbox", { name: "Now (set a different time)" }),
    );
    await userEvent.click(within(form).getByRole("button", { name: "Save recording" }));

    await waitFor(() =>
      expect(waist).toHaveAccessibleDescription("Enter a value from 40.0 cm to 250.0 cm."),
    );
    await expect(weight).not.toHaveAttribute("aria-invalid");
    await expect(within(form).getByLabelText("Date")).toHaveAccessibleDescription(
      "This time is in the future.",
    );
    await expect(within(toastRegion()).queryByRole("listitem")).toBeNull();
  },
});

// A failed save keeps the form and raises a sticky toast; Retry resends the same recording, ids
// included, so the server stores it once.
export const ErrorThenRetry = meta.story({
  name: "Error + retry",
  beforeEach: ({ msw }) => {
    let attempts = 0;
    msw.use(
      ...api(() => {
        attempts += 1;
        return attempts === 1
          ? failure("internal", 500)
          : ok(recordingOf([readingOf("waist", 84, "2026-03-01T09:30:00.000Z")]));
      }),
    );
  },
  play: async ({ canvas }) => {
    const form = await canvas.findByRole("form", { name: "New recording" });
    await addMeasure(form, "Waist");
    await userEvent.type(within(form).getByRole("textbox", { name: "Waist" }), "84");
    await userEvent.click(within(form).getByRole("button", { name: "Save recording" }));

    const region = toastRegion();
    await within(region).findByText("Something went wrong. Nothing was saved.");
    await expect(within(form).getByRole("textbox", { name: "Waist" })).toHaveValue("84");

    await userEvent.click(within(region).getByRole("button", { name: "Retry" }));
    await expect(await canvas.findByText("Opened waist")).toBeVisible();
    const [first, retried] = sent.recordReadings;
    await expect(sent.recordReadings).toHaveLength(2);
    await expect(retried).toEqual(first);
  },
});
