import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { toast, Toaster } from "@wellkin/core/web";
import { delay, HttpResponse, http } from "msw";
import { expect, userEvent, waitFor, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { StoryTimeZone } from "../../../../.storybook/time-zones.ts";
import { Preferences } from "./settings.tsx";

const PREFS_GET = "/api/capabilities/core/prefs/get";
const PREFS_UPDATE = "/api/capabilities/core/prefs/update";

const saved = { unitSystem: "metric", timeZone: StoryTimeZone.Kathmandu, version: 3 } as const;
const deviceTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;

const ok = (value: unknown) => HttpResponse.json({ ok: true, value });
const failure = (code: string, status: number) =>
  HttpResponse.json({ ok: false, error: { code, message: "Failed" } }, { status });

const meta = preview.meta({
  title: "App/Preferences",
  component: Preferences,
  // A fresh cache per story, with the toaster the app shell mounts.
  decorators: [
    (Story) => (
      <QueryClientProvider
        client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
      >
        <Story />
        <Toaster />
      </QueryClientProvider>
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
    await canvas.findByRole("heading", { level: 2, name: "Preferences" });
    const units = canvas.getByRole("group", { name: "Unit system" });
    await expect(within(units).getByRole("radio", { name: /Metric/ })).toBeChecked();
    await expect(within(units).getByRole("radio", { name: /Imperial/ })).not.toBeChecked();
    await expect(units).toHaveTextContent("Body fat is always %");
    await expect(units).toHaveTextContent("Stored readings are never converted");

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
    await expect(canvas.getByRole("status")).toHaveTextContent("Unsaved changes");
    await expect(canvas.getByRole("button", { name: "Save" })).toBeEnabled();

    await userEvent.click(canvas.getByRole("button", { name: "Discard" }));
    await expect(canvas.getByRole("radio", { name: /Metric/ })).toBeChecked();
    await expect(canvas.getByRole("combobox", { name: "Time zone" })).toHaveValue(
      StoryTimeZone.Kathmandu,
    );
    await expect(canvas.queryByText("Unsaved changes")).toBeNull();
  },
});

// The device shortcut appears only while the chosen zone differs from the device's.
export const UseDeviceTimeZone = meta.story({
  name: "Use device timezone",
  beforeEach: ({ msw }) => {
    msw.use(http.post(PREFS_GET, () => ok(saved)));
  },
  play: async ({ canvas }) => {
    const shortcut = await canvas.findByRole("button", {
      name: `Use this device's (${deviceTimeZone.replaceAll("_", " ")})`,
    });
    await userEvent.click(shortcut);
    await expect(canvas.getByRole("combobox", { name: "Time zone" })).toHaveValue(deviceTimeZone);
    await expect(canvas.queryByRole("button", { name: /Use this device's/ })).toBeNull();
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

// Save sends the draft with the loaded version, toasts, and refetches every cached query.
export const Saved = meta.story({
  beforeEach: ({ msw }) => {
    const calls = savedCalls;
    calls.prefsGet = 0;
    calls.update = [];
    let current: { unitSystem: string; timeZone: string; version: number } = saved;
    msw.use(
      http.post(PREFS_GET, () => {
        calls.prefsGet += 1;
        return ok(current);
      }),
      http.post(PREFS_UPDATE, async ({ request }) => {
        calls.update.push(await request.json());
        // The story only switches to Imperial, so the server's answer is fixed.
        current = { unitSystem: "imperial", timeZone: saved.timeZone, version: 4 };
        return ok(current);
      }),
    );
  },
  play: async ({ canvas }) => {
    const calls = savedCalls;
    await userEvent.click(await canvas.findByRole("radio", { name: /Imperial/ }));
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));

    // Visible once mounted (toast motion is off in stories).
    await waitFor(() => expect(within(toastRegion()).getByText("Preferences saved")).toBeVisible());
    await expect(calls.update).toEqual([
      { unitSystem: "imperial", timeZone: StoryTimeZone.Kathmandu, expectedVersion: 3 },
    ]);
    await waitFor(() => expect(calls.prefsGet).toBe(2));
    await expect(canvas.getByRole("radio", { name: /Imperial/ })).toBeChecked();
    await expect(canvas.queryByText("Unsaved changes")).toBeNull();
    // Saving lasts until the refetch it started settles, which the request count cannot see.
    await waitFor(() => expect(canvas.getByRole("button", { name: "Save" })).toBeDisabled());
  },
});

// A failed save keeps the draft and raises a sticky toast whose Retry saves again.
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

    const region = toastRegion();
    await within(region).findByText("Something went wrong. Nothing was saved.");
    await expect(canvas.getByRole("status")).toHaveTextContent("Unsaved changes");
    await expect(canvas.getByRole("radio", { name: /Imperial/ })).toBeChecked();

    await userEvent.click(within(region).getByRole("button", { name: "Retry" }));
    await waitFor(() => expect(canvas.queryByText("Unsaved changes")).toBeNull());
    // Shown once mounted; with toast motion off in stories, no fade-in to race.
    await waitFor(() => expect(within(region).getByText("Preferences saved")).toBeVisible());
  },
});

// Saved elsewhere since loading: Reload discards the draft and shows the latest prefs.
export const Conflict = meta.story({
  beforeEach: ({ msw }) => {
    let gets = 0;
    msw.use(
      http.post(PREFS_GET, () =>
        ++gets === 1
          ? ok(saved)
          : ok({ unitSystem: "metric", timeZone: StoryTimeZone.London, version: 4 }),
      ),
      http.post(PREFS_UPDATE, () => failure("conflict", 409)),
    );
  },
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole("radio", { name: /Imperial/ }));
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));

    const region = toastRegion();
    await within(region).findByText(
      "This changed since you opened it. Reload to see the latest version.",
    );
    await userEvent.click(within(region).getByRole("button", { name: "Reload" }));

    await waitFor(() =>
      expect(canvas.getByRole("combobox", { name: "Time zone" })).toHaveValue(StoryTimeZone.London),
    );
    await expect(canvas.getByRole("radio", { name: /Metric/ })).toBeChecked();
    await expect(canvas.queryByText("Unsaved changes")).toBeNull();
  },
});
