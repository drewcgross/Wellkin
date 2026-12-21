import { focusManager, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ClockProvider, toast, Toaster } from "@wellkin/core/web";
import { delay, HttpResponse, http } from "msw";
import type { ReactNode } from "react";
import { createMemoryRouter, Link, RouterProvider } from "react-router";
import { expect, screen, userEvent, waitFor, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { StoryFormats } from "../../../../.storybook/date-time-formats.ts";
import { storyClock } from "../../../../.storybook/story-clock.ts";
import { StoryTimeZone } from "../../../../.storybook/time-zones.ts";
import { Preferences } from "./preferences.tsx";
import { withLeaveGuards } from "../../../../.storybook/leave-guards.tsx";

const PREFS_GET = "/api/capabilities/core/prefs/get";
const PREFS_UPDATE = "/api/capabilities/core/prefs/update";

const saved = {
  unitSystem: "metric",
  timeZone: StoryTimeZone.Kathmandu,
  ...StoryFormats.Default,
  version: 3,
} as const;
const deviceTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;

const ok = (value: unknown) => HttpResponse.json({ ok: true, value });
const failure = (code: string, status: number) =>
  HttpResponse.json({ ok: false, error: { code, message: "Failed" } }, { status });

function Routed({ page }: { page: ReactNode }) {
  const router = createMemoryRouter(
    withLeaveGuards([
      {
        path: "/account/preferences",
        element: (
          <>
            <Link to="/account/personal">Personal details</Link>
            {page}
          </>
        ),
      },
      { path: "/account/personal", element: <h2>Personal details</h2> },
    ]),
    { initialEntries: ["/account/preferences"] },
  );
  return <RouterProvider router={router} />;
}

const meta = preview.meta({
  title: "App/Preferences",
  component: Preferences,
  // A fresh cache per story, with the toaster the app shell mounts, on the story clock, at its
  // route, so leaving with unsaved changes can be asked about.
  decorators: [
    (Story) => (
      <ClockProvider clock={storyClock}>
        <QueryClientProvider
          client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
        >
          <Routed page={<Story />} />
          <Toaster />
        </QueryClientProvider>
      </ClockProvider>
    ),
  ],
  beforeEach: () => () => toast.dismissAll(),
});

const toastRegion = () => within(document.body).getByRole("region", { name: /Notifications/ });

export const Default = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(http.post(PREFS_GET, () => ok(saved)));
  },
  play: async ({ canvas }) => {
    // The heading shows at once, before the saved preferences load.
    await expect(canvas.getByRole("heading", { level: 2, name: "Preferences" })).toBeVisible();
    const units = await canvas.findByRole("group", { name: "Unit system" });
    // The choice's label is its section's heading.
    await expect(
      within(units).getByRole("heading", { level: 3, name: "Unit system" }),
    ).toBeVisible();
    await expect(canvas.getByRole("region", { name: "Date and time" })).toContainElement(
      canvas.getByRole("combobox", { name: "Time zone" }),
    );
    await expect(within(units).getByRole("radio", { name: /Metric/ })).toBeChecked();
    await expect(within(units).getByRole("radio", { name: /Imperial/ })).not.toBeChecked();
    await expect(units).toHaveTextContent(
      "Choose the units you prefer. Existing readings are unaffected.",
    );

    const zone = canvas.getByRole("combobox", { name: "Time zone" });
    await expect(zone).toHaveValue(StoryTimeZone.Kathmandu);
    await expect(within(zone).getByRole("option", { selected: true })).toHaveTextContent(
      "Asia/Kathmandu (UTC+5:45)",
    );

    await expect(canvas.getByRole("button", { name: "Save" })).toBeDisabled();
    await expect(canvas.getByRole("button", { name: "Discard" })).toBeDisabled();
    await expect(canvas.queryByText("Unsaved changes")).toBeNull();
  },
});

// Each format is offered as an example of today, on the saved zone's calendar and clock: the
// story clock's 09:30 UTC is 15:15 in Kathmandu.
export const DateAndTimeFormats = meta.story({
  name: "Date and time formats",
  beforeEach: ({ msw }) => {
    msw.use(http.post(PREFS_GET, () => ok(saved)));
  },
  play: async ({ canvas }) => {
    const dateFormat = await canvas.findByRole("combobox", { name: "Date format" });
    await expect(dateFormat).toHaveValue("month-first");
    await expect(
      within(dateFormat)
        .getAllByRole("option")
        .map((option) => option.textContent),
    ).toEqual(["Mar 1, 2026", "1 Mar 2026", "2026-03-01"]);

    const timeFormat = canvas.getByRole("combobox", { name: "Time format" });
    await expect(timeFormat).toHaveValue("12h");
    await expect(
      within(timeFormat)
        .getAllByRole("option")
        .map((option) => option.textContent),
    ).toEqual(["12-hour (3:15 PM)", "24-hour (15:15)"]);

    const firstDay = canvas.getByRole("combobox", { name: "First day of week" });
    await expect(firstDay).toHaveValue("monday");
    await expect(within(firstDay).getAllByRole("option")).toHaveLength(7);
    await expect(firstDay).toHaveAccessibleDescription(
      "Sets the starting day for weekly calendars and summaries. Weekly views are coming soon.",
    );
  },
});

// Editing shows the bar; Discard puts the saved values back.
export const Dirty = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(http.post(PREFS_GET, () => ok(saved)));
  },
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole("radio", { name: /Imperial/ }));
    await userEvent.selectOptions(
      canvas.getByRole("combobox", { name: "Time zone" }),
      StoryTimeZone.Auckland,
    );
    await userEvent.selectOptions(canvas.getByRole("combobox", { name: "Date format" }), "iso");
    await userEvent.selectOptions(canvas.getByRole("combobox", { name: "Time format" }), "24h");
    await userEvent.selectOptions(
      canvas.getByRole("combobox", { name: "First day of week" }),
      "sunday",
    );
    await expect(canvas.getByRole("status")).toHaveTextContent("Unsaved changes");
    await expect(canvas.getByRole("button", { name: "Save" })).toBeEnabled();

    await userEvent.click(canvas.getByRole("button", { name: "Discard" }));
    await expect(canvas.getByRole("radio", { name: /Metric/ })).toBeChecked();
    await expect(canvas.getByRole("combobox", { name: "Time zone" })).toHaveValue(
      StoryTimeZone.Kathmandu,
    );
    await expect(canvas.getByRole("combobox", { name: "Date format" })).toHaveValue("month-first");
    await expect(canvas.getByRole("combobox", { name: "Time format" })).toHaveValue("12h");
    await expect(canvas.getByRole("combobox", { name: "First day of week" })).toHaveValue("monday");
    await expect(canvas.queryByText("Unsaved changes")).toBeNull();
  },
});

// Leaving with unsaved changes asks first; Keep editing stays with them, Discard changes leaves.
export const LeavingAsks = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(http.post(PREFS_GET, () => ok(saved)));
  },
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole("radio", { name: /Imperial/ }));
    const leave = canvas.getByRole("link", { name: "Personal details" });
    await userEvent.click(leave);
    const warning = await screen.findByRole("alertdialog", { name: "Discard unsaved changes?" });
    await expect(warning).toHaveAccessibleDescription(
      "Your changes to Preferences aren't saved. Discarding them keeps what was saved before.",
    );
    await userEvent.click(within(warning).getByRole("button", { name: "Keep editing" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    await expect(canvas.getByRole("radio", { name: /Imperial/ })).toBeChecked();

    await userEvent.click(leave);
    await userEvent.click(
      within(
        await screen.findByRole("alertdialog", { name: "Discard unsaved changes?" }),
      ).getByRole("button", { name: "Discard changes" }),
    );
    await expect(
      await canvas.findByRole("heading", { level: 2, name: "Personal details" }),
    ).toBeVisible();
  },
});

// Changing a format, then changing it back, leaves nothing to save.
export const FormatChangedBack = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(http.post(PREFS_GET, () => ok(saved)));
  },
  play: async ({ canvas }) => {
    const timeFormat = await canvas.findByRole("combobox", { name: "Time format" });
    await userEvent.selectOptions(timeFormat, "24h");
    await expect(canvas.getByRole("status")).toHaveTextContent("Unsaved changes");
    await userEvent.selectOptions(timeFormat, "12h");
    await expect(canvas.queryByText("Unsaved changes")).toBeNull();
    await expect(canvas.getByRole("button", { name: "Save" })).toBeDisabled();
  },
});

// The device shortcut appears only while the chosen zone differs from the device's.
export const UseDeviceTimeZone = meta.story({
  name: "Use device timezone",
  beforeEach: ({ msw }) => {
    msw.use(http.post(PREFS_GET, () => ok(saved)));
  },
  play: async ({ canvas }) => {
    const zone = await canvas.findByRole("combobox", { name: "Time zone" });
    await expect(zone).toHaveAccessibleDescription(
      "Controls how dates and times are displayed throughout Wellkin.",
    );
    const shortcut = canvas.getByRole("button", { name: "Use device time zone" });
    await userEvent.click(shortcut);
    await expect(zone).toHaveValue(deviceTimeZone);
    await expect(canvas.queryByRole("button", { name: "Use device time zone" })).toBeNull();
    await expect(canvas.getByRole("status")).toHaveTextContent("Unsaved changes");
  },
});

// While the update is in flight the form is locked and Save says so.
export const Saving = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(
      http.post(PREFS_GET, () => ok(saved)),
      http.post(PREFS_UPDATE, async () => {
        await delay("infinite");
        return ok(saved);
      }),
    );
  },
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole("radio", { name: /Imperial/ }));
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await expect(await canvas.findByRole("button", { name: "Saving…" })).toBeDisabled();
    await expect(canvas.getByRole("button", { name: "Discard" })).toBeDisabled();
    await expect(canvas.getByRole("radio", { name: /Metric/ })).toBeDisabled();
  },
});

// What the Saved story's handlers received, reset before it runs.
const savedCalls = { prefsGet: 0, update: [] as unknown[] };

// Save sends the draft with the loaded version, confirms in the save bar, and refetches every
// cached query.
export const Saved = meta.story({
  beforeEach: ({ msw }) => {
    const calls = savedCalls;
    calls.prefsGet = 0;
    calls.update = [];
    let current: Record<string, unknown> = saved;
    msw.use(
      http.post(PREFS_GET, () => {
        calls.prefsGet += 1;
        return ok(current);
      }),
      http.post(PREFS_UPDATE, async ({ request }) => {
        calls.update.push(await request.json());
        // The story only switches to Imperial and day-first dates, so the answer is fixed.
        current = { ...saved, unitSystem: "imperial", dateFormat: "day-first", version: 4 };
        return ok(current);
      }),
    );
  },
  play: async ({ canvas }) => {
    const calls = savedCalls;
    await userEvent.click(await canvas.findByRole("radio", { name: /Imperial/ }));
    await userEvent.selectOptions(
      canvas.getByRole("combobox", { name: "Date format" }),
      "day-first",
    );
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(canvas.getByRole("status")).toHaveTextContent("Preferences saved"));
    await expect(calls.update).toEqual([
      {
        unitSystem: "imperial",
        timeZone: StoryTimeZone.Kathmandu,
        dateFormat: "day-first",
        timeFormat: "12h",
        firstDayOfWeek: "monday",
        expectedVersion: 3,
      },
    ]);
    await waitFor(() => expect(calls.prefsGet).toBe(2));
    await expect(canvas.getByRole("radio", { name: /Imperial/ })).toBeChecked();
    await expect(canvas.getByRole("combobox", { name: "Date format" })).toHaveValue("day-first");
    await expect(canvas.queryByText("Unsaved changes")).toBeNull();
    // Saving lasts until the refetch it started settles, which the request count cannot see.
    await waitFor(() => expect(canvas.getByRole("button", { name: "Save" })).toBeDisabled());
  },
});

// A failed save keeps the draft and says why in the save bar, whose Try again saves again.
export const ErrorThenRetry = meta.story({
  name: "Error + retry",
  beforeEach: ({ msw }) => {
    let updates = 0;
    msw.use(
      http.post(PREFS_GET, () => ok(saved)),
      http.post(PREFS_UPDATE, () =>
        ++updates === 1 ? failure("internal", 500) : ok({ ...saved, unitSystem: "imperial" }),
      ),
    );
  },
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole("radio", { name: /Imperial/ }));
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));

    const status = canvas.getByRole("status");
    await waitFor(() =>
      expect(status).toHaveTextContent("Something went wrong. Nothing was saved."),
    );
    await expect(canvas.getByRole("radio", { name: /Imperial/ })).toBeChecked();
    await expect(within(toastRegion()).queryByRole("status")).toBeNull();

    await userEvent.click(canvas.getByRole("button", { name: "Try again" }));
    await waitFor(() => expect(status).toHaveTextContent("Preferences saved"));
  },
});

// Saved elsewhere since loading: the save bar says the changes weren't saved, and the draft stays,
// through a refetch of the newer version and a try at leaving, until Discard and reload shows the
// latest prefs, focus on the first field.
let conflictGets = 0;
export const Conflict = meta.story({
  beforeEach: ({ msw }) => {
    conflictGets = 0;
    msw.use(
      http.post(PREFS_GET, () =>
        ++conflictGets === 1
          ? ok(saved)
          : ok({ ...saved, timeZone: StoryTimeZone.London, timeFormat: "24h", version: 4 }),
      ),
      http.post(PREFS_UPDATE, () => failure("conflict", 409)),
    );
  },
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole("radio", { name: /Imperial/ }));
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));

    await waitFor(() =>
      expect(canvas.getByRole("status")).toHaveTextContent(
        "This changed since you opened it, so your changes weren't saved. Reloading discards them.",
      ),
    );
    await expect(canvas.getByRole("radio", { name: /Imperial/ })).toBeChecked();
    await expect(canvas.queryByRole("button", { name: "Discard" })).toBeNull();

    // Coming back to the window refetches the newer version; the draft stays over it.
    focusManager.setFocused(false);
    focusManager.setFocused(true);
    await waitFor(() => expect(conflictGets).toBe(2));
    await expect(canvas.getByRole("radio", { name: /Imperial/ })).toBeChecked();
    await expect(canvas.getByRole("combobox", { name: "Time zone" })).toHaveValue(
      StoryTimeZone.Kathmandu,
    );

    // Leaving still asks, since the draft isn't saved.
    await userEvent.click(canvas.getByRole("link", { name: "Personal details" }));
    const warning = await screen.findByRole("alertdialog", { name: "Discard unsaved changes?" });
    await userEvent.click(within(warning).getByRole("button", { name: "Keep editing" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());

    await userEvent.click(canvas.getByRole("button", { name: "Discard and reload" }));
    await waitFor(() =>
      expect(canvas.getByRole("combobox", { name: "Time zone" })).toHaveValue(StoryTimeZone.London),
    );
    await expect(canvas.getByRole("combobox", { name: "Time format" })).toHaveValue("24h");
    await expect(canvas.getByRole("radio", { name: /Metric/ })).toBeChecked();
    await expect(canvas.queryByText("Unsaved changes")).toBeNull();
    // Focus is on the first field, to carry on editing.
    await expect(canvas.getByRole("radio", { name: /Metric/ })).toHaveFocus();
  },
});
