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
import { customScaleOf, measurementList, readingOf, readingPage, recordingOf } from "../../seed.ts";
import { BiometricsLayout } from "./biometrics-layout.tsx";
import { StoryFormats } from "../../../../.storybook/date-time-formats.ts";

// A scale measurement's input in the recording sheet: a row of its values to choose from, its ends'
// meanings under the ends, when it has at most 11 steps; a number field when it has more.

const API = "/api/capabilities";
const RECORD_READINGS = `${API}/modules/biometrics/recordReadings`;
const metric = {
  unitSystem: "metric",
  timeZone: StoryTimeZone.London,
  ...StoryFormats.Default,
  version: 1,
} as const;
const renderText = createTextRenderer({ bundled: { ...coreCatalogue, ...biometricsMessages } });
const ok = (value: unknown) => HttpResponse.json({ ok: true, value });
const saved = readingOf("energy", 7, "2026-03-01T09:30:00.000Z");
const ALERTNESS = customScaleOf("Alertness", {
  min: 1,
  max: 100,
  lowLabel: "Asleep",
  highLabel: "Wired",
});

/** What the stories' API received, reset by `api` before each story. */
const sent: { recordReadings: unknown[] } = { recordReadings: [] };

function api(answerRecord?: () => Response) {
  sent.recordReadings = [];
  return [
    http.post(`${API}/modules/biometrics/listMeasurements`, () =>
      ok({ items: [...measurementList().items, ALERTNESS] }),
    ),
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
  args: { path: "/biometrics/measurements/energy?record=" },
  beforeEach: () => () => toast.dismissAll(),
});

// A 0 to 10 scale is a row of 11 values, none chosen until the user picks one; the ends'
// meanings are under the ends and describe them. Arrow keys move along the row, choosing as
// they go, with the focus ring on the value chosen.
export const ZeroToTenRow = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...api());
  },
  play: async ({ canvas }) => {
    const form = await screen.findByRole("dialog", { name: "New recording" });
    await within(form).findByRole("button", { name: /^Save/ });
    await userEvent.selectOptions(
      within(form).getByRole("combobox", { name: "Add a measurement" }),
      "Energy",
    );
    await userEvent.click(within(form).getByRole("button", { name: "Add" }));
    const row = within(form).getByRole("radiogroup", { name: "Energy" });
    await waitFor(() => expect(row).toHaveAccessibleDescription("No readings yet"));
    const values = within(row).getAllByRole("radio");
    await expect(values).toHaveLength(11);
    await expect(within(row).getByRole("radio", { name: "0" })).toHaveAccessibleDescription("None");
    await expect(within(row).getByRole("radio", { name: "10" })).toHaveAccessibleDescription(
      "Very high",
    );
    await expect(within(row).getByText("None")).toBeVisible();
    await expect(within(row).getByText("Very high")).toBeVisible();
    for (const value of values) await expect(value).not.toBeChecked();

    // Added, the row takes focus; arrows choose as they move.
    await expect(within(row).getByRole("radio", { name: "0" })).toHaveFocus();
    await userEvent.keyboard("{ArrowRight}{ArrowRight}{ArrowRight}{ArrowLeft}");
    const two = within(row).getByRole("radio", { name: "2" });
    await expect(two).toBeChecked();
    await expect(two).toHaveFocus();
    await expect(two).toHaveStyle({ outlineStyle: "solid", outlineWidth: "2px" });
    // Every value is a 44px target (rounded: the sheet may still be easing into place).
    for (const value of values) {
      const { width, height } = value.getBoundingClientRect();
      await expect(Math.round(Math.min(width, height))).toBeGreaterThanOrEqual(44);
    }

    await userEvent.click(within(row).getByRole("radio", { name: "7" }));
    await userEvent.click(within(form).getByRole("button", { name: "Save" }));

    await expect(await canvas.findByText("Showing /biometrics/measurements/energy")).toBeVisible();
    await expect(sent.recordReadings).toMatchObject([
      { readings: [{ measurement: "energy", value: { value: 7, unit: "scale:0-10" } }] },
    ]);
  },
});

// Opened for the measurement, it rates the same way; the server's not_whole_number is shown with the
// row and marks it invalid.
export const ForTheMeasurement = meta.story({
  args: { path: "/biometrics/measurements/energy?record=energy" },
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
    const sheet = await screen.findByRole("dialog", { name: "Energy" });
    const row = await within(sheet).findByRole("radiogroup", { name: "Energy" });

    await userEvent.click(within(row).getByRole("radio", { name: "4" }));
    await userEvent.click(within(sheet).getByRole("button", { name: "Save" }));

    await expect(
      await within(sheet).findByText("Enter a whole number from 0 to 10."),
    ).toBeVisible();
    await expect(row).toBeInvalid();
    await expect(row).toHaveAccessibleDescription(/Enter a whole number from 0 to 10\./);
    await expect(sent.recordReadings).toMatchObject([
      { readings: [{ measurement: "energy", value: { value: 4, unit: "scale:0-10" } }] },
    ]);
  },
});

// A scale with more than 11 steps is typed as a whole number, its ends' meanings as the field's
// hint; a fraction or a number past an end is caught inline and nothing is sent.
export const LargeSpanNumberField = meta.story({
  args: { path: `/biometrics/measurements/${ALERTNESS.id}?record=${ALERTNESS.id}` },
  beforeEach: ({ msw }) => {
    msw.use(...api());
  },
  play: async () => {
    const sheet = await screen.findByRole("dialog", { name: "Alertness" });
    const field = await within(sheet).findByRole("textbox", { name: "Alertness" });
    await expect(within(sheet).queryByRole("radiogroup")).toBeNull();
    await waitFor(() =>
      expect(field).toHaveAccessibleDescription("No readings yet 1 = Asleep, 100 = Wired"),
    );
    await expect(field).toHaveAttribute("inputmode", "numeric");

    for (const typed of ["6.5", "101"]) {
      await userEvent.clear(field);
      await userEvent.type(field, typed);
      await userEvent.click(within(sheet).getByRole("button", { name: "Save" }));
      await expect(field).toHaveAccessibleDescription(/Enter a whole number from 1 to 100\./);
    }
    await expect(sent.recordReadings).toEqual([]);

    await userEvent.clear(field);
    await userEvent.type(field, "64");
    await userEvent.click(within(sheet).getByRole("button", { name: "Save" }));

    await waitFor(() =>
      expect(sent.recordReadings).toMatchObject([
        { readings: [{ measurement: ALERTNESS.id, value: { value: 64, unit: "scale:1-100" } }] },
      ]),
    );
  },
});

// The latest reading as context reads "N / max", read aloud "N out of max": a screen reader
// would say "slash".
export const LatestAsContext = meta.story({
  args: { path: "/biometrics/measurements/energy?record=energy" },
  beforeEach: ({ msw }) => {
    msw.use(...api());
    msw.use(
      http.post(`${API}/modules/biometrics/listReadings`, () =>
        ok(readingPage(readingOf("energy", 3, "2026-02-27T08:00:00.000Z"))),
      ),
    );
  },
  play: async () => {
    const sheet = await screen.findByRole("dialog", { name: "Energy" });
    const row = await within(sheet).findByRole("radiogroup", { name: "Energy" });
    await waitFor(() =>
      expect(row).toHaveAccessibleDescription(/^Last: 3 out of 10 · Feb 27(, \d{4})?$/),
    );
    await expect(within(row).getByText(/^Last: 3 \/ 10 · Feb 27/)).toBeVisible();
  },
});

// A chosen value can be cleared, leaving the scale blank so it isn't recorded; focus returns to
// the row's low end. Clear's label stays bare; a screen reader hears which scale it clears.
export const ClearChoice = meta.story({
  args: { path: "/biometrics/measurements/energy?record=energy" },
  beforeEach: ({ msw }) => {
    msw.use(...api());
  },
  play: async () => {
    const sheet = await screen.findByRole("dialog", { name: "Energy" });
    const row = await within(sheet).findByRole("radiogroup", { name: "Energy" });
    await expect(within(sheet).queryByRole("button", { name: "Clear" })).toBeNull();
    // On a wide screen the values share one row.
    const tops = within(row)
      .getAllByRole("radio")
      .map((value) => Math.round(value.getBoundingClientRect().top));
    await expect(new Set(tops).size).toBe(1);

    await userEvent.click(within(row).getByRole("radio", { name: "4" }));
    await expect(within(sheet).getByRole("button", { name: "Save" })).toBeVisible();
    const clear = within(sheet).getByRole("button", { name: "Clear" });
    await expect(clear).toHaveAccessibleDescription("Energy");
    await userEvent.click(clear);

    for (const radio of within(row).getAllByRole("radio")) await expect(radio).not.toBeChecked();
    await expect(within(row).getByRole("radio", { name: "0" })).toHaveFocus();
    await expect(within(sheet).queryByRole("button", { name: "Clear" })).toBeNull();
    await expect(within(sheet).getByRole("button", { name: "Save" })).toBeVisible();
  },
});
