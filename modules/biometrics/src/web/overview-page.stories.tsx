import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ClientProvider, createClient } from "@wellkin/client";
import { coreCatalogue, createTextRenderer } from "@wellkin/core";
import { ClockProvider, TextProvider } from "@wellkin/core/web";
import { HttpResponse, http } from "msw";
import { z } from "zod";
import { createMemoryRouter, RouterProvider, useLocation } from "react-router";
import { expect, userEvent, waitFor, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { storyClock } from "../../../../.storybook/story-clock.ts";
import { StoryTimeZone } from "../../../../.storybook/time-zones.ts";
import { biometricsMessages } from "../../messages.ts";
import {
  checkInOf,
  measurementList,
  metricPointsOf,
  providedCheckIns,
  readingOf,
  readingPage,
  recordingOf,
  trackingGroupOf,
} from "../../seed.ts";
import { OverviewPage } from "./overview-page.tsx";
import { StoryFormats } from "../../../../.storybook/date-time-formats.ts";

const API = "/api/capabilities/modules/biometrics";
const PREFS_GET = "/api/capabilities/core/prefs/get";

// Kathmandu (UTC+5:45, no DST): 02:15 UTC is 08:00 there.
const prefs = {
  unitSystem: "metric",
  timeZone: StoryTimeZone.Kathmandu,
  ...StoryFormats.Default,
  version: 1,
} as const;

const renderText = createTextRenderer({ bundled: { ...coreCatalogue, ...biometricsMessages } });

/** Where a link leads, stood in for by its path. */
function Elsewhere() {
  return <p>{`Opened ${useLocation().pathname}`}</p>;
}

function RoutedOverview() {
  const router = createMemoryRouter(
    [
      { path: "/biometrics", Component: OverviewPage },
      { path: "*", Component: Elsewhere },
    ],
    { initialEntries: ["/biometrics"] },
  );
  return (
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <ClientProvider client={createClient()}>
        <ClockProvider clock={storyClock}>
          <TextProvider render={renderText}>
            <RouterProvider router={router} />
          </TextProvider>
        </ClockProvider>
      </ClientProvider>
    </QueryClientProvider>
  );
}

type Recording = ReturnType<typeof recordingOf>;

const ok = (value: unknown) => HttpResponse.json({ ok: true, value });

const listBody = z.object({ measurement: z.string() });
const sourceBody = z.object({ trackingGroup: z.string().nullable() });

/** Each source the user chose for their cards, in order. */
let sourcesSet: (string | null)[] = [];

const provided = providedCheckIns();
const [daily, weekly] = provided;

function api({
  checkIns = provided,
  recordings = [],
  trackingGroups = [],
  overviewSource = null,
}: {
  checkIns?: ReturnType<typeof providedCheckIns>;
  recordings?: Recording[];
  trackingGroups?: ReturnType<typeof trackingGroupOf>[];
  /** The tracking group the user chose for their cards, or null for Recently recorded. */
  overviewSource?: string | null;
}) {
  let source = overviewSource;
  const readings = recordings.flatMap(({ readings: inRecording }) => inRecording);
  const recorded = [...new Set(readings.map(({ measurement }) => measurement))];
  return [
    http.post(`${API}/listMeasurements`, () => ok(measurementList({}, recorded))),
    // The latest reading of each recorded measurement, for its card; no trends.
    http.post(`${API}/listReadings`, async ({ request }) => {
      const { measurement } = listBody.parse(await request.json());
      const newest = readings
        .filter((reading) => reading.measurement === measurement)
        .toSorted((a, b) => b.takenAt.localeCompare(a.takenAt));
      return ok(readingPage(...newest.slice(0, 1)));
    }),
    http.post(`${API}/metricValues`, () => ok(metricPointsOf())),
    http.post(PREFS_GET, () => ok(prefs)),
    http.post(`${API}/listCheckIns`, () => ok({ items: checkIns })),
    http.post(`${API}/listRecordings`, () => ok({ items: recordings, nextCursor: null })),
    http.post(`${API}/listTrackingGroups`, () => ok({ items: trackingGroups })),
    http.post(`${API}/getOverviewSource`, () => ok({ trackingGroup: source })),
    http.post(`${API}/setOverviewSource`, async ({ request }) => {
      ({ trackingGroup: source } = sourceBody.parse(await request.json()));
      sourcesSet.push(source);
      return ok({ trackingGroup: source });
    }),
  ];
}

const morningWeighIn = (() => {
  const recording = { id: "019ca8bb-b5c0-7000-8000-00000000aaaa", version: 1 };
  const takenAt = "2026-02-28T02:15:00.000Z";
  return recordingOf([
    readingOf("weight", 81.64, takenAt, { recording }),
    readingOf("waist", 90, takenAt, { recording }),
  ]);
})();
const eveningBodyFat = recordingOf([readingOf("body-fat", 22.46, "2026-02-26T14:15:00.000Z")]);

const meta = preview.meta({
  title: "Biometrics/Overview",
  component: RoutedOverview,
});

// The first check-in invites the user in, every check-in has a card to start it, and the recent
// recordings lead to the recording history.
export const WithCheckInsAndRecordings = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...api({ recordings: [morningWeighIn, eveningBodyFat] }));
  },
  play: async ({ canvas }) => {
    const invitation = await canvas.findByRole("region", { name: "A moment to check in" });
    // Time-neutral and free of obligation: nothing is due, missed or late.
    await expect(invitation).not.toHaveTextContent(/today|due|missed|overdue|streak/i);
    // Start opens the recording sheet for the check-in over Overview.
    await expect(within(invitation).getByRole("link", { name: "Start check-in" })).toHaveAttribute(
      "href",
      `/biometrics?checkIn=${daily?.id ?? ""}`,
    );
  },
});

// The sections in the order the user needs them: the invitation, their measurements, their check-ins,
// then what they recorded.
export const SectionOrder = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...api({ recordings: [morningWeighIn, eveningBodyFat] }));
  },
  play: async ({ canvas }) => {
    await canvas.findByRole("region", { name: "Your measurements" });
    await expect(
      canvas.getAllByRole("heading", { level: 2 }).map((heading) => heading.textContent),
    ).toEqual(["A moment to check in", "Your measurements", "Check-ins", "Recent recordings"]);
  },
});

// On a wide screen the compact measurement cards sit three to a row.
export const MeasurementCardsThreeWide = meta.story({
  decorators: [
    (Story) => (
      <div style={{ width: 1024 }}>
        <Story />
      </div>
    ),
  ],
  beforeEach: ({ msw }) => {
    msw.use(...api({ recordings: [morningWeighIn, eveningBodyFat] }));
  },
  play: async ({ canvas }) => {
    const cards = await canvas.findByRole("region", { name: "Your measurements" });
    const tops = within(cards)
      .getAllByRole("listitem")
      .map((card) => Math.round(card.getBoundingClientRect().top));
    await expect(tops).toHaveLength(3);
    await expect(new Set(tops).size).toBe(1);
  },
});

const cardNames = (region: HTMLElement) =>
  within(region)
    .getAllByRole("heading", { level: 3 })
    .map((heading) => heading.textContent);

const bodyComposition = trackingGroupOf("Body composition", ["body-fat", "hips", "weight"]);
const heartHealth = trackingGroupOf("Heart health", ["waist"]);
const sourcePicker = (region: HTMLElement) =>
  within(region).getByRole("combobox", { name: "Show" });

// Without tracking groups there is nothing to choose: Recently recorded, and no picker.
export const NoTrackingGroups = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...api({ recordings: [morningWeighIn, eveningBodyFat] }));
  },
  play: async ({ canvas }) => {
    const cards = await canvas.findByRole("region", { name: "Your measurements" });
    await expect(cardNames(cards)).toEqual(["Weight", "Waist", "Body fat"]);
    await expect(within(cards).queryByRole("combobox")).toBeNull();
  },
});

// The user picks a tracking group beside the heading: its measurements in its order, the choice
// kept for them; and back to Recently recorded.
export const ChoosesATrackingGroup = meta.story({
  beforeEach: ({ msw }) => {
    sourcesSet = [];
    msw.use(
      ...api({
        recordings: [morningWeighIn, eveningBodyFat],
        trackingGroups: [bodyComposition, heartHealth],
      }),
    );
  },
  play: async ({ canvas }) => {
    const cards = await canvas.findByRole("region", { name: "Your measurements" });
    const picker = sourcePicker(cards);
    await expect(picker).toHaveDisplayValue("Recently recorded");

    await userEvent.selectOptions(picker, "Heart health");
    await waitFor(() => expect(cardNames(cards)).toEqual(["Waist"]));
    await waitFor(() => expect(sourcesSet).toEqual([heartHealth.id]));

    await userEvent.selectOptions(picker, "Recently recorded");
    await waitFor(() => expect(cardNames(cards)).toEqual(["Weight", "Waist", "Body fat"]));
    await waitFor(() => expect(sourcesSet).toEqual([heartHealth.id, null]));
  },
});

// A chosen group shows only its own measurements, in its order: one never recorded says so, with no
// value or trend, and nothing tops the group up.
export const ChosenTrackingGroup = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(
      ...api({
        recordings: [morningWeighIn, eveningBodyFat],
        trackingGroups: [heartHealth, bodyComposition],
        overviewSource: bodyComposition.id,
      }),
    );
  },
  play: async ({ canvas }) => {
    const cards = await canvas.findByRole("region", { name: "Your measurements" });
    await expect(sourcePicker(cards)).toHaveDisplayValue("Body composition");
    await expect(cardNames(cards)).toEqual(["Body fat", "Hips", "Weight"]);
    await expect(within(cards).getByRole("link", { name: /^Hips/ })).toHaveTextContent(
      /^HipsNot recorded yet/,
    );
  },
});

// A group holding more than fit shows its first six, in its order, and says so.
export const LargeTrackingGroup = meta.story({
  beforeEach: ({ msw }) => {
    const members = ["weight", "waist", "hips", "chest", "neck", "thigh", "calf", "body-fat"];
    const everything = trackingGroupOf("Everything", members);
    msw.use(
      ...api({
        recordings: [morningWeighIn, eveningBodyFat],
        trackingGroups: [everything],
        overviewSource: everything.id,
      }),
    );
  },
  play: async ({ canvas }) => {
    const cards = await canvas.findByRole("region", { name: "Your measurements" });
    await expect(cardNames(cards)).toEqual(["Weight", "Waist", "Hips", "Chest", "Neck", "Thigh"]);
    await expect(
      within(cards).getByText("The first 6 of its 8 measurements, in the group's order"),
    ).toBeVisible();
  },
});

// A chosen group since deleted leaves Recently recorded.
export const ChosenGroupDeleted = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(
      ...api({
        recordings: [morningWeighIn, eveningBodyFat],
        trackingGroups: [heartHealth],
        overviewSource: bodyComposition.id,
      }),
    );
  },
  play: async ({ canvas }) => {
    const cards = await canvas.findByRole("region", { name: "Your measurements" });
    await expect(sourcePicker(cards)).toHaveDisplayValue("Recently recorded");
    await expect(cardNames(cards)).toEqual(["Weight", "Waist", "Body fat"]);
  },
});

// Each check-in is a compact pill, its name over its description, or over its measurements when it
// has none; the whole pill starts it.
export const CheckInPills = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(
      ...api({
        checkIns: [...provided, checkInOf("Before a run", ["weight", "resting-heart-rate"])],
        recordings: [morningWeighIn],
      }),
    );
  },
  play: async ({ canvas }) => {
    const checkIns = await canvas.findByRole("region", { name: "Check-ins" });
    await expect(
      within(checkIns)
        .getAllByRole("heading", { level: 3 })
        .map((heading) => heading.textContent),
    ).toEqual(["Daily check-in", "Weekly check-in", "Recovery check-in", "Before a run"]);
    const weeklyPill = within(checkIns).getByRole("link", { name: /^Weekly check-in/ });
    await expect(weeklyPill).toHaveAttribute("href", `/biometrics?checkIn=${weekly?.id ?? ""}`);
    // The pill holds the check-in's name and its default description; no Start button.
    await expect(
      within(weeklyPill).getByRole("heading", { level: 3, name: "Weekly check-in" }),
    ).toBeVisible();
    await expect(weeklyPill).toHaveTextContent("Longer-term tracking");
    // Without a description, the pill lists its measurements.
    await expect(within(checkIns).getByRole("link", { name: /^Before a run/ })).toHaveTextContent(
      "Weight, Resting heart rate",
    );
    await expect(within(checkIns).queryByText("Start", { exact: true })).toBeNull();
    // The check-ins are managed on their own tab.
    await expect(within(checkIns).getByRole("link", { name: "Manage groups" })).toHaveAttribute(
      "href",
      "/biometrics/check-ins",
    );
  },
});

export const RecentRecordings = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...api({ recordings: [morningWeighIn, eveningBodyFat] }));
  },
  play: async ({ canvas }) => {
    const recent = await canvas.findByRole("region", { name: "Recent recordings" });
    const [newest, older, ...rest] = within(recent).getAllByRole("listitem");
    await expect(rest).toEqual([]);
    if (!newest || !older) throw new Error("Expected two recent recordings");
    // Newest first, in the user's timezone, with each reading's value and unit.
    // Each leads with the measurement, then when it was collected, then the value.
    // Each recording by its date alone, no time; this year's date without its year.
    await expect(newest).toHaveTextContent(/^WeightFeb 2881\.6 kgWaist90\.0 cm$/);
    await expect(older).toHaveTextContent(/^Body fatFeb 2622\.5%$/);

    await userEvent.click(within(newest).getByRole("link"));
    await expect(await canvas.findByText("Opened /biometrics/recordings")).toBeVisible();
  },
});

// A scale's value reads "N / max", read aloud "N out of max": a screen reader would say "slash".
export const RecentScaleRecording = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(
      ...api({ recordings: [recordingOf([readingOf("pain", 3, "2026-02-28T02:15:00.000Z")])] }),
    );
  },
  play: async ({ canvas }) => {
    const recent = await canvas.findByRole("region", { name: "Recent recordings" });
    const [recording] = within(recent).getAllByRole("listitem");
    if (!recording) throw new Error("Expected a recent recording");
    await expect(within(recording).getByText("3 / 10")).toBeVisible();
    await expect(within(recording).getByRole("link")).toHaveAccessibleName(
      "Pain Feb 28 3 out of 10",
    );
  },
});

export const ViewAllRecordings = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...api({ recordings: [morningWeighIn] }));
  },
  play: async ({ canvas }) => {
    const recent = await canvas.findByRole("region", { name: "Recent recordings" });
    await expect(within(recent).getByRole("link", { name: "View history" })).toHaveAttribute(
      "href",
      "/biometrics/recordings",
    );
  },
});

// Before the first reading: the check-ins and an invitation to record one, and no empty list.
export const NoReadings = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...api({}));
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole("region", { name: "A moment to check in" })).toBeVisible();
    await expect(canvas.getByRole("region", { name: "Check-ins" })).toBeVisible();
    await expect(canvas.queryByRole("region", { name: "Recent recordings" })).toBeNull();

    const first = canvas.getByRole("region", { name: "Your first reading" });
    // It opens the recording sheet over Overview.
    await expect(within(first).getByRole("link", { name: "Record a reading" })).toHaveAttribute(
      "href",
      "/biometrics?record=",
    );
    await expect(canvas.queryByRole("img")).toBeNull();
  },
});

// A user who deleted every check-in is offered a new one instead of an invitation.
export const NoCheckIns = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...api({ checkIns: [], recordings: [morningWeighIn] }));
  },
  play: async ({ canvas }) => {
    const checkIns = await canvas.findByRole("region", { name: "Check-ins" });
    await expect(canvas.queryByRole("region", { name: "A moment to check in" })).toBeNull();
    await expect(within(checkIns).getByRole("link", { name: "New check-in" })).toHaveAttribute(
      "href",
      "/biometrics/check-ins/new",
    );
  },
});

// The user's own check-in leads the invitation when it is first in their order.
export const OwnCheckInFirst = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...api({ checkIns: [checkInOf("Before a run", ["weight"]), ...provided] }));
  },
  play: async ({ canvas }) => {
    const invitation = await canvas.findByRole("region", { name: "A moment to check in" });
    // The name sits in the invitation's text, never in its link.
    await expect(invitation).toHaveTextContent(
      "Before a run: record the measurements that matter to you. Skip any you don't have.",
    );
    const start = within(invitation).getByRole("link");
    await expect(start).toHaveAccessibleName("Start check-in");
    await expect(start).toHaveAccessibleDescription(/^Before a run: /);
  },
});

export const LoadFailed = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(
      http.post(`${API}/listCheckIns`, () =>
        HttpResponse.json(
          { ok: false, error: { code: "internal", message: "Failed" } },
          { status: 500 },
        ),
      ),
      ...api({}),
    );
  },
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByRole("heading", { level: 1, name: "Couldn't load this page" }),
    ).toBeVisible();
  },
});

// On a phone every section fits the width, nothing scrolls sideways, and the measurement cards stack.
export const Narrow = meta.story({
  decorators: [
    (Story) => (
      <div data-testid="phone" style={{ width: 360 }}>
        <Story />
      </div>
    ),
  ],
  beforeEach: ({ msw }) => {
    msw.use(...api({ recordings: [morningWeighIn, eveningBodyFat] }));
  },
  play: async ({ canvas }) => {
    await canvas.findByRole("region", { name: "Recent recordings" });
    const measurements = await canvas.findByRole("region", { name: "Your measurements" });
    const phone = canvas.getByTestId("phone");
    const { right } = phone.getBoundingClientRect();
    const overflowing = [...phone.querySelectorAll("*")].filter(
      (element) => element.getBoundingClientRect().right > right,
    );
    await expect(overflowing).toEqual([]);
    await expect(phone.scrollWidth).toBeLessThanOrEqual(phone.clientWidth);
    const tops = within(measurements)
      .getAllByRole("listitem")
      .map((card) => card.getBoundingClientRect().top);
    await expect(tops).toEqual(tops.toSorted((a, b) => a - b));
    await expect(new Set(tops).size).toBe(tops.length);
  },
});
