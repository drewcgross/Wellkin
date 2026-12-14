import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ClientProvider, createClient } from "@wellkin/client";
import { coreCatalogue, createTextRenderer } from "@wellkin/core";
import { TextProvider, Toaster, toast } from "@wellkin/core/web";
import { HttpResponse, http } from "msw";
import { createMemoryRouter, RouterProvider, useLocation } from "react-router";
import { expect, fireEvent, screen, userEvent, waitFor, within } from "storybook/test";
import { z } from "zod";
import preview from "../../../../.storybook/preview.tsx";
import { StoryTimeZone } from "../../../../.storybook/time-zones.ts";
import { biometricsMessages } from "../../messages.ts";
import { measureList, readingOf, readingPage, recordingOf } from "../../seed.ts";
import { BiometricsLayout } from "./biometrics-layout.tsx";

const API = "/api/capabilities";
const RECORD_READINGS = `${API}/modules/biometrics/recordReadings`;

const metric = { unitSystem: "metric", timeZone: StoryTimeZone.Kathmandu, version: 1 } as const;
const renderText = createTextRenderer({ bundled: { ...coreCatalogue, ...biometricsMessages } });
const UUID_V7 = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

/** The page under the sheet, stood in for by its URL. */
function Page() {
  const { pathname, search } = useLocation();
  return <p>{`Showing ${pathname}${search}`}</p>;
}

function Routed({ path }: { path: string }) {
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

const ok = (value: unknown) => HttpResponse.json({ ok: true, value });
const failure = (code: string, status: number, details?: unknown) =>
  HttpResponse.json({ ok: false, error: { code, message: "Failed", details } }, { status });
const toastRegion = () => within(document.body).getByRole("region", { name: /Notifications/ });

/** The user's latest weight: Feb 27 in Kathmandu. Never offered as the new value. */
const lastWeight = readingOf("weight", 81.64, "2026-02-27T08:00:00.000Z");

const listBody = z.object({ measure: z.string() });
const recordBody = z.object({
  id: z.string(),
  takenAt: z.string(),
  readings: z.array(
    z.object({
      id: z.string(),
      measure: z.enum(["weight", "body-fat", "waist"]),
      value: z.object({ value: z.number() }),
    }),
  ),
});

/** What the stories' API received, reset by `api` before each story. */
const sent: { recordReadings: unknown[] } = { recordReadings: [] };

/** A fake of the API the sheet uses; `answerRecord` overrides how each recording is answered. */
function api(answerRecord?: (attempt: number) => Response | undefined) {
  sent.recordReadings = [];
  let attempts = 0;
  return [
    http.post(`${API}/modules/biometrics/listMeasures`, () => ok(measureList({}, ["weight"]))),
    http.post(`${API}/core/prefs/get`, () => ok(metric)),
    http.post(`${API}/modules/biometrics/listReadings`, async ({ request }) => {
      const { measure } = listBody.parse(await request.json());
      return ok(measure === "weight" ? readingPage(lastWeight) : readingPage());
    }),
    http.post(RECORD_READINGS, async ({ request }) => {
      const json = await request.json();
      sent.recordReadings.push(json);
      attempts += 1;
      const answer = answerRecord?.(attempts);
      if (answer) return answer;
      const body = recordBody.parse(json);
      const readings = body.readings.map(({ id, measure, value }) =>
        readingOf(measure, value.value, body.takenAt, { id }),
      );
      return ok(recordingOf(readings));
    }),
  ];
}

const meta = preview.meta({
  title: "Biometrics/Recording sheet",
  component: Routed,
  args: { path: "/biometrics/recordings?record=" },
  beforeEach: () => () => toast.dismissAll(),
});

/** The sheet, once its form has loaded. */
async function sheetNamed(name: string) {
  const sheet = await screen.findByRole("dialog", { name });
  await within(sheet).findByRole("button", { name: /^Save/ });
  return sheet;
}

async function addMeasure(sheet: HTMLElement, name: string) {
  await userEvent.selectOptions(
    within(sheet).getByRole("combobox", { name: "Add a measure" }),
    name,
  );
  await userEvent.click(within(sheet).getByRole("button", { name: "Add" }));
}

// Record, on any tab, opens the empty sheet over that tab's page.
export const OpenedByRecord = meta.story({
  args: { path: "/biometrics/recordings" },
  beforeEach: ({ msw }) => {
    msw.use(...api());
  },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("link", { name: "Record" }));
    const sheet = await sheetNamed("New recording");
    await expect(canvas.getByText("Showing /biometrics/recordings?record=")).toBeInTheDocument();
    await expect(
      within(sheet).getByRole("group", { name: "Measures" }),
    ).toHaveAccessibleDescription("Add the measures you want to record.");
    await expect(within(sheet).queryAllByRole("textbox")).toEqual([]);

    await userEvent.click(within(sheet).getByRole("button", { name: "Close" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await expect(canvas.getByText("Showing /biometrics/recordings")).toBeVisible();
    await expect(canvas.getByRole("link", { name: "Record" })).toHaveFocus();
  },
});

// Empty: any measure can be added and removed. Each input shows the latest reading as context
// but starts blank; the save button counts the values filled in, and blank ones aren't sent.
// Saved, the sheet closes on the same page and the toast gives the count.
export const Empty = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...api());
  },
  play: async ({ canvas }) => {
    const sheet = await sheetNamed("New recording");
    await userEvent.click(within(sheet).getByRole("button", { name: "Save readings" }));
    await expect(
      within(sheet).getByRole("group", { name: "Measures" }),
    ).toHaveAccessibleDescription(/Enter at least one value\./);
    await expect(sent.recordReadings).toEqual([]);

    await addMeasure(sheet, "Weight");
    const weight = within(sheet).getByRole("textbox", { name: "Weight" });
    await expect(weight).toHaveFocus();
    await expect(weight).toHaveValue("");
    // The latest reading arrives after the input, which never waits for it.
    await waitFor(() =>
      expect(weight).toHaveAccessibleDescription("Latest: 81.6 kg · Feb 27, 2026"),
    );
    await addMeasure(sheet, "Body fat");
    await addMeasure(sheet, "Waist");
    await waitFor(() =>
      expect(within(sheet).getByRole("textbox", { name: "Waist" })).toHaveAccessibleDescription(
        "No readings yet",
      ),
    );
    const picker = within(sheet).getByRole("combobox", { name: "Add a measure" });
    await expect(within(picker).queryByRole("option", { name: "Waist" })).toBeNull();
    await userEvent.click(within(sheet).getByRole("button", { name: "Remove Body fat" }));
    await expect(within(sheet).queryByRole("textbox", { name: "Body fat" })).toBeNull();
    await addMeasure(sheet, "Body fat");

    await userEvent.type(weight, "81.2");
    await expect(within(sheet).getByRole("button", { name: "Save 1 reading" })).toBeVisible();
    await userEvent.type(within(sheet).getByRole("textbox", { name: "Body fat" }), "22.5");
    await expect(within(sheet).getByText("Measures left blank won't be recorded.")).toBeVisible();
    await userEvent.click(within(sheet).getByRole("button", { name: "Save 2 readings" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await expect(canvas.getByText("Showing /biometrics/recordings")).toBeVisible();
    await within(toastRegion()).findByText("2 readings saved");
    await expect(sent.recordReadings).toEqual([
      {
        id: expect.stringMatching(UUID_V7),
        takenAt: expect.any(String),
        note: null,
        readings: [
          {
            id: expect.stringMatching(UUID_V7),
            measure: "weight",
            value: { value: 81.2, unit: "kg" },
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

// "Record <measure>" opens the sheet with just that measure: its latest reading as context, its
// value blank. The note is one per recording, behind "Add a note".
export const SingleMeasure = meta.story({
  args: { path: "/biometrics/measures/weight?record=weight" },
  beforeEach: ({ msw }) => {
    msw.use(...api());
  },
  play: async ({ canvas }) => {
    const sheet = await sheetNamed("Record Weight");
    const weight = await within(sheet).findByRole("textbox", { name: "Weight" });
    await expect(weight).toHaveValue("");
    await waitFor(() =>
      expect(weight).toHaveAccessibleDescription("Latest: 81.6 kg · Feb 27, 2026"),
    );
    await expect(within(sheet).queryByRole("combobox", { name: "Add a measure" })).toBeNull();
    await expect(within(sheet).queryByRole("button", { name: "Remove Weight" })).toBeNull();

    await expect(within(sheet).queryByRole("textbox", { name: "Note (optional)" })).toBeNull();
    await userEvent.click(within(sheet).getByRole("button", { name: "Add a note" }));
    const note = within(sheet).getByRole("textbox", { name: "Note (optional)" });
    await expect(note).toHaveFocus();
    await userEvent.type(note, "Fasted");
    await expect(within(sheet).queryByRole("button", { name: "Add a note" })).toBeNull();

    await userEvent.type(weight, "81.2");
    await userEvent.click(within(sheet).getByRole("button", { name: "Save 1 reading" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await expect(canvas.getByText("Showing /biometrics/measures/weight")).toBeVisible();
    await within(toastRegion()).findByText("1 reading saved");
    await expect(sent.recordReadings).toMatchObject([
      { note: "Fasted", readings: [{ measure: "weight", value: { value: 81.2, unit: "kg" } }] },
    ]);
  },
});

// Collected now unless changed: Change reveals a required date and an optional time, read on the
// user's clock (UTC+5:45 here); a date alone is 12:00.
export const CollectionTime = meta.story({
  args: { path: "/biometrics/measures/weight?record=weight" },
  beforeEach: ({ msw }) => {
    msw.use(...api());
  },
  play: async () => {
    const sheet = await sheetNamed("Record Weight");
    const collected = within(sheet).getByRole("group", { name: "Collected" });
    await expect(collected).toHaveTextContent(/Now/);
    await expect(within(sheet).queryByLabelText("Date")).toBeNull();
    const change = within(collected).getByRole("button", { name: "Change" });
    await expect(change).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(change);

    const date = within(collected).getByLabelText("Date");
    await expect(date).toHaveFocus();
    await expect(date).toBeRequired();
    await expect(within(collected).getByLabelText("Time (optional)")).toHaveValue("");
    await fireEvent.change(date, { target: { value: "" } });
    await userEvent.type(within(sheet).getByRole("textbox", { name: "Weight" }), "81.2");
    await userEvent.click(within(sheet).getByRole("button", { name: "Save 1 reading" }));
    await expect(date).toHaveAccessibleDescription("Enter a date.");
    await expect(sent.recordReadings).toEqual([]);

    await fireEvent.change(date, { target: { value: "2026-02-14" } });
    await userEvent.click(within(sheet).getByRole("button", { name: "Save 1 reading" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await expect(sent.recordReadings).toMatchObject([{ takenAt: "2026-02-14T06:15:00.000Z" }]);
  },
});

export const CollectionDateAndTime = meta.story({
  args: { path: "/biometrics/measures/weight?record=weight" },
  beforeEach: ({ msw }) => {
    msw.use(...api());
  },
  play: async () => {
    const sheet = await sheetNamed("Record Weight");
    await userEvent.type(within(sheet).getByRole("textbox", { name: "Weight" }), "81.2");
    await userEvent.click(within(sheet).getByRole("button", { name: "Change" }));
    await fireEvent.change(within(sheet).getByLabelText("Date"), {
      target: { value: "2026-02-14" },
    });
    await fireEvent.change(within(sheet).getByLabelText("Time (optional)"), {
      target: { value: "07:30" },
    });
    // Back to now, then changed again: the date and time typed are kept.
    await userEvent.click(within(sheet).getByRole("button", { name: "Use now" }));
    await expect(within(sheet).queryByLabelText("Date")).toBeNull();
    await userEvent.click(within(sheet).getByRole("button", { name: "Change" }));
    await expect(within(sheet).getByLabelText("Time (optional)")).toHaveValue("07:30");
    await userEvent.click(within(sheet).getByRole("button", { name: "Save 1 reading" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await expect(sent.recordReadings).toMatchObject([{ takenAt: "2026-02-14T01:45:00.000Z" }]);
  },
});

// A value outside its limits is caught inline and nothing is sent; a rule the server reports is
// shown on the field it concerns, never as a toast.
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
  play: async () => {
    const sheet = await sheetNamed("New recording");
    await addMeasure(sheet, "Weight");
    await addMeasure(sheet, "Waist");
    const weight = within(sheet).getByRole("textbox", { name: "Weight" });
    const waist = within(sheet).getByRole("textbox", { name: "Waist" });
    await userEvent.type(weight, "1000");
    await userEvent.type(waist, "80");
    await userEvent.click(within(sheet).getByRole("button", { name: "Save 2 readings" }));
    await expect(weight).toHaveAccessibleDescription(/Enter a value from 20.0 kg to 400.0 kg\.$/);
    await expect(sent.recordReadings).toEqual([]);

    await userEvent.clear(weight);
    await userEvent.type(weight, "81.6");
    await userEvent.click(within(sheet).getByRole("button", { name: "Change" }));
    await userEvent.click(within(sheet).getByRole("button", { name: "Save 2 readings" }));

    await waitFor(() =>
      expect(waist).toHaveAccessibleDescription(/Enter a value from 40.0 cm to 250.0 cm\.$/),
    );
    await expect(weight).not.toHaveAttribute("aria-invalid");
    await expect(within(sheet).getByLabelText("Date")).toHaveAccessibleDescription(
      "This time is in the future.",
    );
    await expect(within(toastRegion()).queryByRole("listitem")).toBeNull();
    await expect(screen.getByRole("dialog")).toBeVisible();
  },
});

// A failed save keeps the sheet open with what was typed and raises a sticky toast; Retry resends
// the same recording, ids included, so the server stores it once.
export const ErrorThenRetry = meta.story({
  name: "Error + retry",
  args: { path: "/biometrics/measures/weight?record=weight" },
  beforeEach: ({ msw }) => {
    msw.use(...api((attempt) => (attempt === 1 ? failure("internal", 500) : undefined)));
  },
  play: async ({ canvas }) => {
    const sheet = await sheetNamed("Record Weight");
    await userEvent.type(within(sheet).getByRole("textbox", { name: "Weight" }), "81.2");
    await userEvent.click(within(sheet).getByRole("button", { name: "Save 1 reading" }));

    const region = toastRegion();
    await within(region).findByText("Something went wrong. Nothing was saved.");
    await expect(within(sheet).getByRole("textbox", { name: "Weight" })).toHaveValue("81.2");

    await userEvent.click(within(region).getByRole("button", { name: "Retry" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await expect(canvas.getByText("Showing /biometrics/measures/weight")).toBeVisible();
    const [first, retried] = sent.recordReadings;
    await expect(sent.recordReadings).toHaveLength(2);
    await expect(retried).toEqual(first);
  },
});

// On a phone the sheet fills the screen.
export const Phone = meta.story({
  args: { path: "/biometrics/measures/weight?record=weight" },
  globals: { viewport: { value: "mobile1" } },
  beforeEach: ({ msw }) => {
    msw.use(...api());
  },
  play: async () => {
    const sheet = await sheetNamed("Record Weight");
    await waitFor(() => expect(sheet.getBoundingClientRect().top).toBe(0));
    await expect(sheet.getBoundingClientRect().width).toBe(window.innerWidth);
    await expect(sheet.getBoundingClientRect().height).toBe(window.innerHeight);
    await expect(within(sheet).getByRole("button", { name: "Save readings" })).toBeVisible();
  },
});
