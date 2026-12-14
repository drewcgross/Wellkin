import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ClientProvider, createClient } from "@wellkin/client";
import { coreCatalogue, createTextRenderer } from "@wellkin/core";
import { TextProvider, Toaster, toast } from "@wellkin/core/web";
import { delay, HttpResponse, http, type HttpHandler } from "msw";
import { createMemoryRouter, RouterProvider } from "react-router";
import { expect, fireEvent, userEvent, waitFor, within } from "storybook/test";
import { z } from "zod";
import preview from "../../../../.storybook/preview.tsx";
import { tokenTextColour } from "../../../../.storybook/token-colour.ts";
import { StoryTimeZone } from "../../../../.storybook/time-zones.ts";
import { biometricsMessages } from "../../messages.ts";
import { measureList, metricPointsOf, readingOf, readingPage, recordingOf } from "../../seed.ts";
import { MeasuresPage } from "./measures-page.tsx";

const API = "/api/capabilities";
const LIST_MEASURES = `${API}/modules/biometrics/listMeasures`;
const LIST_READINGS = `${API}/modules/biometrics/listReadings`;
const RECORD_READINGS = `${API}/modules/biometrics/recordReadings`;
const PREFS_GET = `${API}/core/prefs/get`;
const LIST_TRACKING_GROUPS = `${API}/modules/biometrics/listTrackingGroups`;
const METRIC_VALUES = `${API}/modules/biometrics/metricValues`;

const listBody = z.object({ measure: z.string(), to: z.string().optional(), limit: z.number() });
const metricValuesBody = z.object({ metricId: z.string() });
const recordBody = z.object({
  id: z.string(),
  takenAt: z.string(),
  readings: z.tuple([
    z.object({
      id: z.string(),
      measure: z.literal("weight"),
      value: z.object({ value: z.number(), unit: z.string() }),
    }),
  ]),
});

const UUID_V7 = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

const metric = { unitSystem: "metric", timeZone: StoryTimeZone.Kathmandu, version: 1 } as const;
const imperial = { ...metric, unitSystem: "imperial" } as const;

const renderText = createTextRenderer({ bundled: { ...coreCatalogue, ...biometricsMessages } });

function RoutedPage({ path }: { path: string }) {
  const router = createMemoryRouter(
    [{ path: "/biometrics/measures/:measure?", Component: MeasuresPage }],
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

type Reading = ReturnType<typeof readingOf>;
type LogAnswer = (body: { id: string }) => Response | Promise<Response>;

/** What the stories' API received, reset by `api` before each story. */
const sent: { recordReadings: unknown[] } = { recordReadings: [] };

const ok = (value: unknown, meta?: unknown) =>
  HttpResponse.json({ ok: true, value, ...(meta ? { meta } : {}) }, { status: meta ? 201 : 200 });
const failure = (code: string, status: number, details?: unknown) =>
  HttpResponse.json({ ok: false, error: { code, message: "Failed", details } }, { status });

/**
 * A stateful fake of the Biometrics API: a logged reading becomes the measure's latest.
 * `answerLog` overrides the answer to each `recordReadings`; by default it is stored and created.
 */
function api(
  prefs: typeof metric | typeof imperial,
  readings: Reading[] = [],
  answerLog?: LogAnswer,
): HttpHandler[] {
  sent.recordReadings = [];
  const stored = [...readings];
  return [
    http.post(LIST_MEASURES, () =>
      ok(
        measureList(
          {},
          stored.map(({ measure }) => measure),
        ),
      ),
    ),
    http.post(PREFS_GET, () => ok(prefs)),
    http.post(LIST_TRACKING_GROUPS, () => ok({ items: [] })),
    http.post(LIST_READINGS, async ({ request }) => {
      const { measure, to, limit } = listBody.parse(await request.json());
      // Never more than one page: the stories hold fewer readings than a page.
      const newest = stored
        .filter(
          (reading) => reading.measure === measure && (to === undefined || reading.takenAt < to),
        )
        .toSorted((a, b) => b.takenAt.localeCompare(a.takenAt))
        .slice(0, limit);
      return ok(readingPage(...newest));
    }),
    http.post(METRIC_VALUES, async ({ request }) => {
      const { metricId } = metricValuesBody.parse(await request.json());
      const measure = metricId.replace("modules.biometrics.", "");
      return ok(metricPointsOf(...stored.filter((reading) => reading.measure === measure)));
    }),
    http.post(RECORD_READINGS, async ({ request }) => {
      const sentBody = await request.json();
      sent.recordReadings.push(sentBody);
      const body = recordBody.parse(sentBody);
      if (answerLog) return answerLog(body);
      await delay(400);
      // The fakes only record pounds or kilograms; the server stores kilograms.
      const [{ id, measure, value }] = body.readings;
      const kg = value.unit === "lb" ? value.value * 0.45359237 : value.value;
      const reading = readingOf(measure, kg, body.takenAt, {
        id,
        recording: { id: body.id, version: 1 },
      });
      stored.push(reading);
      return ok(recordingOf([reading]), { outcome: "created" });
    }),
  ];
}

const toastRegion = () => within(document.body).getByRole("region", { name: /Notifications/ });

const meta = preview.meta({
  title: "Biometrics/Page",
  component: RoutedPage,
  beforeEach: () => () => toast.dismissAll(),
});

export const MeasureSelected = meta.story({
  args: { path: "/biometrics/measures/body-fat" },
  beforeEach: ({ msw }) => {
    msw.use(
      ...api(metric, [
        readingOf("body-fat", 22.9, "2026-02-20T08:00:00.000Z"),
        readingOf("body-fat", 22.46, "2026-02-28T20:00:00.000Z"),
        readingOf("weight", 81.64, "2026-02-27T08:00:00.000Z"),
      ]),
    );
  },
  play: async ({ canvas }) => {
    const title = await canvas.findByRole("heading", { level: 1, name: "Measures" });
    // Headings are Evergreen, the strong-text token.
    await expect(title).toHaveStyle({ color: tokenTextColour("text-text-strong") });
    const list = canvas.getByRole("navigation", { name: "Measures" });
    // The catalogue opens on the measures with readings.
    const links = within(list).getAllByRole("link");
    await expect(links.map((link) => link.querySelector("span")?.textContent)).toEqual([
      "Weight",
      "Body fat",
      undefined,
    ]);

    const active = within(list).getByRole("link", { name: /^Body fat/ });
    await expect(active).toHaveAttribute("aria-current", "page");
    await expect(active).toHaveClass("bg-selected/50", "before:bg-primary");
    // The list shows each measure's latest value and date (in the user's timezone).
    await waitFor(() => expect(active).toHaveTextContent("Body fat22.5% · Mar 1, 2026"));
    const weight = within(list).getByRole("link", { name: /^Weight/ });
    await waitFor(() => expect(weight).toHaveTextContent("Weight81.6 kg · Feb 27, 2026"));
    await expect(weight).not.toHaveAttribute("aria-current");

    const detail = canvas.getByRole("region", { name: "Body fat" });
    const detailHeading = within(detail).getByRole("heading", { level: 2 });
    await expect(detailHeading).toHaveTextContent("Body fat");
    await expect(detailHeading).toHaveStyle({ color: tokenTextColour("text-text-strong") });
    // The latest value heads the detail and leads the readings list.
    await waitFor(() => expect(within(detail).getAllByText("22.5%")).toHaveLength(2));
    await expect(within(detail).getByText("Latest, Mar 1, 2026")).toBeVisible();
    await expect(within(detail).getByRole("form", { name: "Quick log" })).toBeVisible();
    // All lists the measures without readings too.
    await userEvent.click(within(list).getByRole("button", { name: /^All/ }));
    await expect(within(list).getByRole("link", { name: "Waist" })).toBeVisible();
  },
});

// /biometrics/measures opens the catalogue with no measure chosen; nothing is picked for the user.
export const NoneChosen = meta.story({
  args: { path: "/biometrics/measures" },
  beforeEach: ({ msw }) => {
    msw.use(...api(metric));
  },
  play: async ({ canvas }) => {
    const weight = await canvas.findByRole("link", { name: "Weight" });
    await expect(weight).not.toHaveAttribute("aria-current");
    await expect(canvas.getByText("Choose a measure to see its readings.")).toBeVisible();
  },
});

// Before the first reading: no latest value, and the Quick log is ready in the user's unit.
export const NoReadings = meta.story({
  args: { path: "/biometrics/measures/waist" },
  beforeEach: ({ msw }) => {
    msw.use(...api(imperial));
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("No readings yet")).toBeVisible();
    const form = canvas.getByRole("form", { name: "Quick log" });
    await expect(within(form).getByRole("textbox", { name: "Waist" })).toHaveValue("");
    await expect(within(form).getByText("in")).toBeVisible();
    await expect(
      within(form).getByRole("checkbox", { name: "Now (set a different time)" }),
    ).not.toBeChecked();
    await expect(within(form).queryByLabelText("Date")).toBeNull();
  },
});

// The detail names the measure, describes it and offers to record it; a derived measure can't be
// recorded, so it offers no Record.
export const DetailActions = meta.story({
  args: { path: "/biometrics/measures/weight" },
  beforeEach: ({ msw }) => {
    msw.use(...api(metric, [readingOf("weight", 82, "2026-02-01T08:00:00.000Z")]));
  },
  play: async ({ canvas }) => {
    const detail = await canvas.findByRole("region", { name: "Weight" });
    await expect(within(detail).getByText("Your body weight.")).toBeVisible();
    await expect(within(detail).getByRole("link", { name: "Record Weight" })).toHaveAttribute(
      "href",
      "/biometrics/record",
    );
    await expect(within(detail).queryByRole("link", { name: "Edit" })).toBeNull();

    const list = canvas.getByRole("navigation", { name: "Measures" });
    // BMI is not available without a height, so it is listed under All.
    await userEvent.click(within(list).getByRole("button", { name: /^All/ }));
    await userEvent.click(within(list).getByRole("link", { name: /^BMI/ }));
    const bmi = await canvas.findByRole("region", { name: "BMI" });
    await expect(within(bmi).queryByRole("link", { name: /^Record / })).toBeNull();
  },
});

// Logging sends the value in the user's unit with a fresh id, and shows Saved only once the
// server confirms; the new reading becomes the latest, in the detail and the list.
export const LogAReading = meta.story({
  args: { path: "/biometrics/measures/weight" },
  beforeEach: ({ msw }) => {
    msw.use(...api(imperial, [readingOf("weight", 82, "2026-02-01T08:00:00.000Z")]));
  },
  play: async ({ canvas }) => {
    const form = await canvas.findByRole("form", { name: "Quick log" });
    await expect(within(form).getByText("lb")).toBeVisible();
    await userEvent.type(within(form).getByRole("textbox", { name: "Weight" }), "180.4");
    await userEvent.type(within(form).getByRole("textbox", { name: "Note (optional)" }), "Fasted");
    await userEvent.click(within(form).getByRole("button", { name: "Log reading" }));

    await expect(await within(form).findByRole("button", { name: "Saving…" })).toBeDisabled();
    await expect(await within(form).findByRole("button", { name: "Saved" })).toBeEnabled();
    await expect(sent.recordReadings).toEqual([
      {
        id: expect.stringMatching(UUID_V7),
        takenAt: expect.any(String),
        note: "Fasted",
        readings: [
          {
            id: expect.stringMatching(UUID_V7),
            measure: "weight",
            value: { value: 180.4, unit: "lb" },
          },
        ],
      },
    ]);
    const logged = await within(toastRegion()).findByText("Reading logged");
    // The toast fades in; wait for it to settle.
    await waitFor(() => expect(logged).toBeVisible());
    await expect(within(form).getByRole("textbox", { name: "Weight" })).toHaveValue("");

    const detail = canvas.getByRole("region", { name: "Weight" });
    await waitFor(() => expect(within(detail).getAllByText("180.4 lb")).toHaveLength(2));
    const list = canvas.getByRole("navigation", { name: "Measures" });
    await expect(within(list).getByRole("link", { name: /^Weight/ })).toHaveTextContent("180.4 lb");
  },
});

// A date with no time is taken at 12:00 in the user's timezone (UTC+5:45 here).
export const BackdatedDateOnly = meta.story({
  name: "Backdated, date only",
  args: { path: "/biometrics/measures/weight" },
  beforeEach: ({ msw }) => {
    msw.use(...api(metric));
  },
  play: async ({ canvas }) => {
    const form = await canvas.findByRole("form", { name: "Quick log" });
    await userEvent.type(within(form).getByRole("textbox", { name: "Weight" }), "81.6");
    await userEvent.click(
      within(form).getByRole("checkbox", { name: "Now (set a different time)" }),
    );
    await expect(within(form).getByRole("checkbox", { name: "Set date and time" })).toBeChecked();
    await fireEvent.change(within(form).getByLabelText("Date"), {
      target: { value: "2026-02-14" },
    });
    await expect(within(form).getByLabelText("Time (optional)")).toHaveValue("");
    await userEvent.click(within(form).getByRole("button", { name: "Log reading" }));

    await within(form).findByRole("button", { name: "Saved" });
    await expect(sent.recordReadings).toMatchObject([{ takenAt: "2026-02-14T06:15:00.000Z" }]);
  },
});

// A date and a time are read on the user's clock.
export const BackdatedWithTime = meta.story({
  name: "Backdated, date and time",
  args: { path: "/biometrics/measures/weight" },
  beforeEach: ({ msw }) => {
    msw.use(...api(metric));
  },
  play: async ({ canvas }) => {
    const form = await canvas.findByRole("form", { name: "Quick log" });
    await userEvent.type(within(form).getByRole("textbox", { name: "Weight" }), "81.6");
    await userEvent.click(within(form).getByRole("checkbox"));
    await fireEvent.change(within(form).getByLabelText("Date"), {
      target: { value: "2026-02-14" },
    });
    await fireEvent.change(within(form).getByLabelText("Time (optional)"), {
      target: { value: "07:30" },
    });
    await userEvent.click(within(form).getByRole("button", { name: "Log reading" }));

    await within(form).findByRole("button", { name: "Saved" });
    await expect(sent.recordReadings).toMatchObject([{ takenAt: "2026-02-14T01:45:00.000Z" }]);
  },
});

// A value outside the limits is caught inline, with the limits in the user's units; nothing is
// sent.
export const OutsideLimits = meta.story({
  args: { path: "/biometrics/measures/weight" },
  beforeEach: ({ msw }) => {
    msw.use(...api(imperial));
  },
  play: async ({ canvas }) => {
    const form = await canvas.findByRole("form", { name: "Quick log" });
    const value = within(form).getByRole("textbox", { name: "Weight" });
    await userEvent.type(value, "1000");
    await userEvent.click(within(form).getByRole("button", { name: "Log reading" }));

    await expect(value).toHaveAccessibleDescription("Enter a value from 44.1 lb to 881.8 lb.");
    await expect(value).toHaveAttribute("aria-invalid", "true");
    await expect(sent.recordReadings).toEqual([]);
  },
});

// A rule the server enforces is shown inline on the field it concerns, never as a toast.
export const ServerRuleViolation = meta.story({
  args: { path: "/biometrics/measures/weight" },
  beforeEach: ({ msw }) => {
    msw.use(
      ...api(metric, [], () =>
        failure("rule_violation", 422, {
          violations: [{ field: "takenAt", rule: "in_future" }],
        }),
      ),
    );
  },
  play: async ({ canvas }) => {
    const form = await canvas.findByRole("form", { name: "Quick log" });
    await userEvent.type(within(form).getByRole("textbox", { name: "Weight" }), "81.6");
    await userEvent.click(within(form).getByRole("checkbox"));
    await fireEvent.change(within(form).getByLabelText("Date"), {
      target: { value: "2026-02-14" },
    });
    await userEvent.click(within(form).getByRole("button", { name: "Log reading" }));

    await waitFor(() =>
      expect(within(form).getByLabelText("Date")).toHaveAccessibleDescription(
        "This time is in the future.",
      ),
    );
    await expect(within(form).getByRole("button", { name: "Log reading" })).toBeEnabled();
    await expect(within(document.body).queryByText(/Nothing was saved/)).toBeNull();
  },
});

// A failed save raises a sticky toast; Retry resends the same recording, ids included.
export const ErrorThenRetry = meta.story({
  name: "Error + retry",
  args: { path: "/biometrics/measures/weight" },
  beforeEach: ({ msw }) => {
    let attempts = 0;
    // Handlers listed first win, so this answer to recordReadings replaces the fake's.
    msw.use(
      http.post(RECORD_READINGS, async ({ request }) => {
        attempts += 1;
        const sentBody = await request.json();
        sent.recordReadings.push(sentBody);
        const body = recordBody.parse(sentBody);
        if (attempts === 1) return failure("internal", 500);
        const [{ id }] = body.readings;
        const reading = readingOf("weight", 81.6, body.takenAt, {
          id,
          recording: { id: body.id, version: 1 },
        });
        return ok(recordingOf([reading]), { outcome: "created" });
      }),
      ...api(metric),
    );
  },
  play: async ({ canvas }) => {
    const form = await canvas.findByRole("form", { name: "Quick log" });
    await userEvent.type(within(form).getByRole("textbox", { name: "Weight" }), "81.6");
    await userEvent.click(within(form).getByRole("button", { name: "Log reading" }));

    const region = toastRegion();
    await within(region).findByText("Something went wrong. Nothing was saved.");
    await expect(within(form).getByRole("button", { name: "Log reading" })).toBeEnabled();
    await expect(within(form).getByRole("textbox", { name: "Weight" })).toHaveValue("81.6");

    await userEvent.click(within(region).getByRole("button", { name: "Retry" }));
    await within(form).findByRole("button", { name: "Saved" });
    const [first, retried] = sent.recordReadings;
    await expect(sent.recordReadings).toHaveLength(2);
    await expect(retried).toEqual(first);
  },
});

export const LoadFailed = meta.story({
  args: { path: "/biometrics/measures/weight" },
  beforeEach: ({ msw }) => {
    msw.use(
      http.post(LIST_MEASURES, () => failure("internal", 500)),
      ...api(metric),
    );
  },
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByRole("heading", { level: 1, name: "Couldn't load this page" }),
    ).toBeVisible();
  },
});
