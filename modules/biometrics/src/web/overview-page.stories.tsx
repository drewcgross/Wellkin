import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ClientProvider, createClient } from "@wellkin/client";
import { coreCatalogue, createTextRenderer } from "@wellkin/core";
import { TextProvider } from "@wellkin/core/web";
import { HttpResponse, http } from "msw";
import { createMemoryRouter, RouterProvider, useLocation } from "react-router";
import { expect, userEvent, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { StoryTimeZone } from "../../../../.storybook/time-zones.ts";
import { biometricsMessages } from "../../messages.ts";
import { checkInOf, measureList, providedCheckIns, readingOf, recordingOf } from "../../seed.ts";
import { OverviewPage } from "./overview-page.tsx";

const API = "/api/capabilities/modules/biometrics";
const PREFS_GET = "/api/capabilities/core/prefs/get";

// Kathmandu (UTC+5:45, no DST): 02:15 UTC is 08:00 there.
const prefs = { unitSystem: "metric", timeZone: StoryTimeZone.Kathmandu, version: 1 } as const;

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
        <TextProvider render={renderText}>
          <RouterProvider router={router} />
        </TextProvider>
      </ClientProvider>
    </QueryClientProvider>
  );
}

type Recording = ReturnType<typeof recordingOf>;

const ok = (value: unknown) => HttpResponse.json({ ok: true, value });

const provided = providedCheckIns();
const [daily, weekly] = provided;

function api({
  checkIns = provided,
  recordings = [],
}: {
  checkIns?: ReturnType<typeof providedCheckIns>;
  recordings?: Recording[];
}) {
  return [
    http.post(`${API}/listMeasures`, () => ok(measureList())),
    http.post(PREFS_GET, () => ok(prefs)),
    http.post(`${API}/listCheckIns`, () => ok({ items: checkIns })),
    http.post(`${API}/listRecordings`, () => ok({ items: recordings, nextCursor: null })),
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
    await canvas.findByRole("heading", { level: 1, name: "Biometrics" });

    const invitation = canvas.getByRole("region", { name: "Ready to check in?" });
    // Time-neutral and free of obligation: nothing is due, missed or late.
    await expect(invitation).not.toHaveTextContent(/today|due|missed|overdue|streak/i);
    // Start opens the recording sheet for the check-in over Overview.
    await expect(
      within(invitation).getByRole("link", { name: "Start Daily check-in" }),
    ).toHaveAttribute("href", `/biometrics?checkIn=${daily?.id ?? ""}`);
  },
});

export const CheckInCards = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...api({ recordings: [morningWeighIn] }));
  },
  play: async ({ canvas }) => {
    const checkIns = await canvas.findByRole("region", { name: "Your check-ins" });
    await expect(
      within(checkIns)
        .getAllByRole("heading", { level: 3 })
        .map((heading) => heading.textContent),
    ).toEqual(["Daily check-in", "Weekly check-in", "Recovery check-in"]);
    const members = within(checkIns).getByRole("list", { name: "Measures in Daily check-in" });
    await expect(within(members).getByText("Weight")).toBeVisible();
    await expect(
      within(checkIns).getByRole("link", { name: "Start Weekly check-in" }),
    ).toHaveAttribute("href", `/biometrics?checkIn=${weekly?.id ?? ""}`);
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
    await expect(newest).toHaveTextContent("Feb 28, 2026, 8:00 AM");
    await expect(newest).toHaveTextContent("Weight81.6 kg");
    await expect(newest).toHaveTextContent("Waist90.0 cm");
    await expect(older).toHaveTextContent("Body fat22.5%");

    await userEvent.click(within(newest).getByRole("link"));
    await expect(await canvas.findByText("Opened /biometrics/recordings")).toBeVisible();
  },
});

export const ViewAllRecordings = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...api({ recordings: [morningWeighIn] }));
  },
  play: async ({ canvas }) => {
    const recent = await canvas.findByRole("region", { name: "Recent recordings" });
    await expect(within(recent).getByRole("link", { name: "View all recordings" })).toHaveAttribute(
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
    await canvas.findByRole("heading", { level: 1, name: "Biometrics" });
    await expect(canvas.getByRole("region", { name: "Ready to check in?" })).toBeVisible();
    await expect(canvas.getByRole("region", { name: "Your check-ins" })).toBeVisible();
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
    const checkIns = await canvas.findByRole("region", { name: "Your check-ins" });
    await expect(canvas.queryByRole("region", { name: "Ready to check in?" })).toBeNull();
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
    const invitation = await canvas.findByRole("region", { name: "Ready to check in?" });
    await expect(within(invitation).getByRole("link")).toHaveAccessibleName("Start Before a run");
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

// On a phone every section fits the width: nothing scrolls sideways.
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
    const phone = canvas.getByTestId("phone");
    const { right } = phone.getBoundingClientRect();
    const overflowing = [...phone.querySelectorAll("*")].filter(
      (element) => element.getBoundingClientRect().right > right,
    );
    await expect(overflowing).toEqual([]);
    await expect(phone.scrollWidth).toBeLessThanOrEqual(phone.clientWidth);
  },
});
