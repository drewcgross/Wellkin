import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ClientProvider, createClient } from "@wellkin/client";
import { coreCatalogue, createTextRenderer } from "@wellkin/core";
import { TextProvider, Toaster, toast } from "@wellkin/core/web";
import { HttpResponse, http } from "msw";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { z } from "zod";
import preview from "../../../../.storybook/preview.tsx";
import { StoryTimeZone } from "../../../../.storybook/time-zones.ts";
import { biometricsMessages } from "../../messages.ts";
import { measurementList, readingOf, recordingOf } from "../../seed.ts";
import { RecordingHistory } from "./recording-history.tsx";
import { StoryFormats } from "../../../../.storybook/date-time-formats.ts";

const API = "/api/capabilities/modules/biometrics";

// Kathmandu (UTC+5:45, no DST): 02:15 UTC is 08:00 there.
const prefs = {
  unitSystem: "metric",
  timeZone: StoryTimeZone.Kathmandu,
  ...StoryFormats.Default,
} as const;
const { items: measurements } = measurementList();

const renderText = createTextRenderer({ bundled: { ...coreCatalogue, ...biometricsMessages } });

function History() {
  return (
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <ClientProvider client={createClient()}>
        <TextProvider render={renderText}>
          <RecordingHistory measurements={measurements} prefs={prefs} />
          <Toaster />
        </TextProvider>
      </ClientProvider>
    </QueryClientProvider>
  );
}

type Recording = ReturnType<typeof recordingOf>;

const ok = (value: unknown) => HttpResponse.json({ ok: true, value });
const failed = (code: string, status: number, details?: unknown) =>
  HttpResponse.json({ ok: false, error: { code, message: "Failed", details } }, { status });

const RECORDING_ID = "019ca8bb-b5c0-7000-8000-0000000000b1";
const recordingRef = { id: RECORDING_ID, version: 2 };
const weight = readingOf("weight", 81.64, "2026-02-28T02:15:00.000Z", {
  note: "Fasted",
  version: 3,
  recording: recordingRef,
});
const waist = readingOf("waist", 90, "2026-02-28T02:15:00.000Z", {
  note: "Fasted",
  recording: recordingRef,
});
const stored = recordingOf([weight, waist]);

const body = z.looseObject({ id: z.string(), expectedVersion: z.number() });

/**
 * A fake Biometrics API over one stored recording: lists it, and records each correction and
 * removal request. `answer` overrides how corrections are answered.
 */
function fakeApi(answer?: () => Response) {
  const requests: Record<string, unknown>[] = [];
  let current: Recording | null = stored;
  const handlers = [
    http.post(`${API}/listRecordings`, () =>
      ok({ items: current ? [current] : [], nextCursor: null }),
    ),
    http.post(`${API}/editReading`, async ({ request }) => {
      requests.push(body.parse(await request.json()));
      return answer ? answer() : ok({});
    }),
    http.post(`${API}/editRecording`, async ({ request }) => {
      const edit = body.parse(await request.json());
      requests.push(edit);
      if (answer) return answer();
      const note = z.object({ note: z.string().nullable() }).partial().parse(edit).note;
      current = current && { ...current, note: note ?? current.note, version: 3 };
      return ok(current);
    }),
    http.post(`${API}/deleteReading`, async ({ request }) => {
      const removal = body.parse(await request.json());
      requests.push(removal);
      const readings = current?.readings.filter(({ id }) => id !== removal.id) ?? [];
      current = current && readings.length > 0 ? { ...current, readings } : null;
      return ok({ id: removal.id, version: 2, recordingDeleted: current === null });
    }),
  ];
  return { handlers, requests };
}

let api = fakeApi();

const meta = preview.meta({
  title: "Biometrics/Correct a recording",
  component: History,
  beforeEach: () => () => toast.dismissAll(),
});

const toastRegion = () => within(document.body).getByRole("region", { name: /Notifications/ });

async function openEditor(canvas: ReturnType<typeof within>) {
  await userEvent.click(await canvas.findByRole("button", { name: "Correct" }));
  return canvas.findByRole("form", { name: "Correct recording" });
}

async function removeReading(form: HTMLElement, measurement: string) {
  // Every reading's Remove reads the same; the measurement it removes describes it.
  const remove = within(form).getByRole("button", {
    name: "Remove reading",
    description: measurement,
  });
  await userEvent.click(remove);
  const dialog = await within(document.body).findByRole("alertdialog", {
    name: "Remove this reading?",
  });
  return dialog;
}

// The form opens with the recording as the user sees it. Changed parts are sent against the
// versions shown: each changed reading, then the recording's time and note.
export const Correct = meta.story({
  beforeEach: ({ msw }) => {
    api = fakeApi();
    msw.use(...api.handlers);
  },
  play: async ({ canvas }) => {
    const form = await openEditor(canvas);
    const date = within(form).getByLabelText("Date");
    await expect(date).toHaveFocus();
    await expect(date).toHaveValue("2026-02-28");
    await expect(within(form).getByLabelText("Time")).toHaveValue("08:00");
    await expect(within(form).getByRole("textbox", { name: "Waist" })).toHaveValue("90");
    const value = within(form).getByRole("textbox", { name: "Weight" });
    await expect(value).toHaveValue("81.6");

    await userEvent.clear(value);
    await userEvent.type(value, "80.9");
    await userEvent.type(within(form).getByRole("textbox", { name: "Note (optional)" }), "!");
    await userEvent.click(within(form).getByRole("button", { name: "Save" }));

    await within(toastRegion()).findByText("Recording corrected");
    await expect(api.requests).toEqual([
      { id: weight.id, expectedVersion: 3, value: { value: 80.9, unit: "kg" } },
      { id: RECORDING_ID, expectedVersion: 2, note: "Fasted!" },
    ]);
    await waitFor(() => expect(canvas.getByRole("button", { name: "Correct" })).toHaveFocus());
  },
});

// A value is checked against the measurement's limits before anything is sent.
export const ValueOutsideLimits = meta.story({
  beforeEach: ({ msw }) => {
    api = fakeApi();
    msw.use(...api.handlers);
  },
  play: async ({ canvas }) => {
    const form = await openEditor(canvas);
    const value = within(form).getByRole("textbox", { name: "Waist" });
    await userEvent.clear(value);
    await userEvent.type(value, "500");

    await userEvent.click(within(form).getByRole("button", { name: "Save" }));

    await expect(value).toHaveAccessibleDescription("Enter a value from 40.0 cm to 250.0 cm.");
    await expect(api.requests).toEqual([]);
  },
});

// A rule the server enforces on the time shows inline on the date, never as a toast.
export const RuleViolation = meta.story({
  beforeEach: ({ msw }) => {
    api = fakeApi(() =>
      failed("rule_violation", 422, { violations: [{ field: "takenAt", rule: "in_future" }] }),
    );
    msw.use(...api.handlers);
  },
  play: async ({ canvas }) => {
    const form = await openEditor(canvas);
    const time = within(form).getByLabelText("Time");
    await userEvent.clear(time);
    await userEvent.type(time, "0915");

    await userEvent.click(within(form).getByRole("button", { name: "Save" }));

    await waitFor(() =>
      expect(within(form).getByLabelText("Date")).toHaveAccessibleDescription(
        "This time is in the future.",
      ),
    );
    await expect(within(toastRegion()).queryByRole("listitem")).toBeNull();
  },
});

// Saving over a newer version fails with a reload prompt.
export const Conflict = meta.story({
  beforeEach: ({ msw }) => {
    api = fakeApi(() => failed("conflict", 409, { currentVersion: 3 }));
    msw.use(...api.handlers);
  },
  play: async ({ canvas }) => {
    const form = await openEditor(canvas);
    await userEvent.type(within(form).getByRole("textbox", { name: "Note (optional)" }), "!");
    await userEvent.click(within(form).getByRole("button", { name: "Save" }));

    const region = toastRegion();
    await within(region).findByText(
      "This changed since you opened it. Reload to see the latest version.",
    );
    await userEvent.click(within(region).getByRole("button", { name: "Reload" }));

    await waitFor(() =>
      expect(canvas.queryByRole("form", { name: "Correct recording" })).toBeNull(),
    );
  },
});

// Removing one reading asks first, then leaves the rest of the recording.
export const RemoveReading = meta.story({
  beforeEach: ({ msw }) => {
    api = fakeApi();
    msw.use(...api.handlers);
  },
  play: async ({ canvas }) => {
    const form = await openEditor(canvas);
    const dialog = await removeReading(form, "Waist");
    await expect(dialog).toHaveTextContent(
      "Waist 90.0 cm leaves this recording. This can't be undone.",
    );
    await userEvent.click(within(dialog).getByRole("button", { name: "Remove" }));

    await within(toastRegion()).findByText("Reading removed");
    await expect(api.requests).toEqual([{ id: waist.id, expectedVersion: 1 }]);
    await waitFor(() => expect(within(form).queryByRole("textbox", { name: "Waist" })).toBeNull());
    await expect(within(form).getByRole("textbox", { name: "Weight" })).toBeVisible();
  },
});

// Removing the only reading left removes the recording; the confirm says so.
export const RemoveLastReading = meta.story({
  beforeEach: ({ msw }) => {
    api = fakeApi();
    msw.use(...api.handlers);
  },
  play: async ({ canvas }) => {
    const form = await openEditor(canvas);
    await userEvent.click(
      within(await removeReading(form, "Waist")).getByRole("button", { name: "Remove" }),
    );
    await waitFor(() => expect(within(form).queryByRole("textbox", { name: "Waist" })).toBeNull());

    const dialog = await removeReading(form, "Weight");
    await expect(dialog).toHaveTextContent(
      "Weight 81.6 kg is this recording's only reading, so the recording goes too. This can't be undone.",
    );
    await userEvent.click(within(dialog).getByRole("button", { name: "Remove" }));

    await within(toastRegion()).findByText("Recording removed");
    await expect(
      await canvas.findByText("Readings you record appear here, grouped as you recorded them."),
    ).toBeVisible();
    await expect(canvas.getByRole("heading", { name: "History" })).toHaveFocus();
  },
});
