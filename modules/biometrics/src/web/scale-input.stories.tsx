import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ClientProvider, createClient } from "@wellkin/client";
import { coreCatalogue, createTextRenderer } from "@wellkin/core";
import { TextProvider, Toaster, toast } from "@wellkin/core/web";
import { HttpResponse, http } from "msw";
import { createMemoryRouter, RouterProvider, useLocation } from "react-router";
import { expect, screen, userEvent, waitFor, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { StoryTimeZone } from "../../../../.storybook/time-zones.ts";
import { biometricsMessages } from "../../messages.ts";
import { measureList, readingOf, readingPage, recordingOf } from "../../seed.ts";
import { BiometricsLayout } from "./biometrics-layout.tsx";

// A scale measure's value field (spec #51): a whole number from its min to its max, its ends'
// meanings shown with it, in the recording sheet whether opened empty or for the measure.

const API = "/api/capabilities";
const RECORD_READINGS = `${API}/modules/biometrics/recordReadings`;
const metric = { unitSystem: "metric", timeZone: StoryTimeZone.London, version: 1 } as const;
const renderText = createTextRenderer({ bundled: { ...coreCatalogue, ...biometricsMessages } });
const ok = (value: unknown) => HttpResponse.json({ ok: true, value });
const saved = readingOf("energy", 7, "2026-03-01T09:30:00.000Z");

/** What the stories' API received, reset by `api` before each story. */
const sent: { recordReadings: unknown[] } = { recordReadings: [] };

function api(answerRecord?: () => Response) {
  sent.recordReadings = [];
  return [
    http.post(`${API}/modules/biometrics/listMeasures`, () => ok(measureList())),
    http.post(`${API}/core/prefs/get`, () => ok(metric)),
    http.post(`${API}/modules/biometrics/listReadings`, () => ok(readingPage())),
    http.post(RECORD_READINGS, async ({ request }) => {
      sent.recordReadings.push(await request.json());
      return answerRecord ? answerRecord() : ok(recordingOf([saved]));
    }),
  ];
}

/** The page under the sheet, stood in for by its URL. */
function Page() {
  const { pathname, search } = useLocation();
  return <p>{`Showing ${pathname}${search}`}</p>;
}

function Record({ path }: { path: string }) {
  const router = createMemoryRouter(
    [
      {
        path: "/biometrics",
        Component: BiometricsLayout,
        children: [{ path: "*", Component: Page }],
      },
    ],
    { initialEntries: [path] },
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

const meta = preview.meta({
  title: "Biometrics/Scale input",
  component: Record,
  args: { path: "/biometrics/measures/energy?record=" },
  beforeEach: () => () => toast.dismissAll(),
});

// A rating is a whole number on the scale: its ends' meanings are the field's description; a
// fraction or a number past an end is caught inline and nothing is sent.
export const RecordingForm = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...api());
  },
  play: async ({ canvas }) => {
    const form = await screen.findByRole("dialog", { name: "New recording" });
    await within(form).findByRole("button", { name: /^Save/ });
    await userEvent.selectOptions(
      within(form).getByRole("combobox", { name: "Add a measure" }),
      "Energy",
    );
    await userEvent.click(within(form).getByRole("button", { name: "Add" }));
    const field = within(form).getByRole("textbox", { name: "Energy" });
    await waitFor(() =>
      expect(field).toHaveAccessibleDescription("No readings yet 0 = None, 10 = Very high"),
    );
    await expect(field).toHaveAttribute("inputmode", "numeric");

    for (const typed of ["6.5", "11"]) {
      await userEvent.clear(field);
      await userEvent.type(field, typed);
      await userEvent.click(within(form).getByRole("button", { name: "Save 1 reading" }));
      await expect(field).toHaveAccessibleDescription(/Enter a whole number from 0 to 10\./);
    }
    await expect(sent.recordReadings).toEqual([]);

    await userEvent.clear(field);
    await userEvent.type(field, "7");
    await userEvent.click(within(form).getByRole("button", { name: "Save 1 reading" }));

    await expect(await canvas.findByText("Showing /biometrics/measures/energy")).toBeVisible();
    await expect(sent.recordReadings).toMatchObject([
      { readings: [{ measure: "energy", value: { value: 7, unit: "scale:0-10" } }] },
    ]);
  },
});

// Opened for the measure, it rates the same way; the server's not_whole_number is shown on the
// field.
export const ForTheMeasure = meta.story({
  args: { path: "/biometrics/measures/energy?record=energy" },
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
  play: async () => {
    const sheet = await screen.findByRole("dialog", { name: "Record Energy" });
    const field = await within(sheet).findByRole("textbox", { name: "Energy" });
    await waitFor(() =>
      expect(field).toHaveAccessibleDescription("No readings yet 0 = None, 10 = Very high"),
    );

    await userEvent.type(field, "4");
    await userEvent.click(within(sheet).getByRole("button", { name: "Save 1 reading" }));

    await expect(
      await within(sheet).findByText("Enter a whole number from 0 to 10."),
    ).toBeVisible();
    await expect(sent.recordReadings).toMatchObject([
      { readings: [{ measure: "energy", value: { value: 4, unit: "scale:0-10" } }] },
    ]);
  },
});
