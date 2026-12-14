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
import { isRecorded } from "./display.ts";
import { measureList, readingOf } from "../../seed.ts";
import { ReadingsByDay } from "./readings-by-day.tsx";

const API = "/api/capabilities/modules/biometrics";

// Kathmandu (UTC+5:45, no DST): 02:15 UTC is 08:00 there.
const prefs = { unitSystem: "metric", timeZone: StoryTimeZone.Kathmandu } as const;
const weight = (() => {
  const measure = measureList()
    .items.filter(isRecorded)
    .find(({ id }) => id === "weight");
  if (!measure) throw new Error("The catalogue has no weight measure");
  return measure;
})();

const renderText = createTextRenderer({ bundled: { ...coreCatalogue, ...biometricsMessages } });

function Readings() {
  return (
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <ClientProvider client={createClient()}>
        <TextProvider render={renderText}>
          <ReadingsByDay measure={weight} prefs={prefs} />
          <Toaster />
        </TextProvider>
      </ClientProvider>
    </QueryClientProvider>
  );
}

type Reading = ReturnType<typeof readingOf>;

const ok = (value: unknown) => HttpResponse.json({ ok: true, value });
const failed = (code: string, status: number, details?: unknown) =>
  HttpResponse.json({ ok: false, error: { code, message: "Failed", details } }, { status });

const editBody = z.looseObject({
  id: z.string(),
  expectedVersion: z.number(),
  note: z.string().nullable().optional(),
});

/**
 * A fake Biometrics API over one stored reading: lists it, and records each edit and delete
 * request, the reading's and its recording's. `editAnswer` overrides how edits are answered.
 */
function fakeApi(stored: Reading, editAnswer?: () => Response) {
  const requests: Record<string, unknown>[] = [];
  let current: Reading | null = stored;
  const handlers = [
    http.post(`${API}/listReadings`, () =>
      ok({ items: current ? [current] : [], nextCursor: null }),
    ),
    http.post(`${API}/editReading`, async ({ request }) => {
      const body = editBody.parse(await request.json());
      requests.push(body);
      if (editAnswer) return editAnswer();
      if (!current) return failed("not_found", 404);
      // The stories correct the value to kilograms.
      const { value } = z.object({ value: z.object({ value: z.number() }) }).parse(body);
      current = {
        ...current,
        value: { ...current.value, value: value.value },
        version: current.version + 1,
      };
      return ok(current);
    }),
    http.post(`${API}/editRecording`, async ({ request }) => {
      const body = editBody.parse(await request.json());
      requests.push(body);
      if (editAnswer) return editAnswer();
      if (!current) return failed("not_found", 404);
      // The stories correct only the note.
      const recording = { ...current.recording, version: current.recording.version + 1 };
      current = { ...current, note: body.note ?? current.note, recording };
      return ok({
        ...recording,
        takenAt: current.takenAt,
        note: current.note,
        readings: [current],
      });
    }),
    http.post(`${API}/deleteReading`, async ({ request }) => {
      requests.push(editBody.parse(await request.json()));
      current = null;
      return ok({ id: stored.id, version: stored.version + 1 });
    }),
  ];
  return {
    handlers,
    requests,
    replace: (reading: Reading) => {
      current = reading;
    },
  };
}

const stored = readingOf("weight", 81.64, "2026-02-28T02:15:00.000Z", {
  note: "Fasted",
  version: 3,
  recording: { id: "019ca8bb-b5c0-7000-8000-0000000000aa", version: 2 },
});

const meta = preview.meta({
  title: "Biometrics/Edit a reading",
  component: Readings,
  beforeEach: () => () => toast.dismissAll(),
});

const toastRegion = () => within(document.body).getByRole("region", { name: /Notifications/ });

async function openEditor(canvas: ReturnType<typeof within>) {
  const reading = await canvas.findByRole("button", { name: /^81\.6 kg/ });
  await userEvent.click(reading);
  return canvas.findByRole("form", { name: "Edit reading" });
}

let api = fakeApi(stored);

// Clicking a reading expands its form in place, filled with the reading in the user's unit and
// timezone. Only changed fields are sent, against the version shown; the note is the recording's.
export const EditNote = meta.story({
  beforeEach: ({ msw }) => {
    api = fakeApi(stored);
    msw.use(...api.handlers);
  },
  play: async ({ canvas }) => {
    const form = await openEditor(canvas);
    const value = within(form).getByRole("textbox", { name: "Weight" });
    await expect(value).toHaveFocus();
    await expect(value).toHaveValue("81.6");
    await expect(within(form).getByLabelText("Date")).toHaveValue("2026-02-28");
    await expect(within(form).getByLabelText("Time")).toHaveValue("08:00");
    const note = within(form).getByRole("textbox", { name: "Note (optional)" });
    await expect(note).toHaveValue("Fasted");

    await userEvent.clear(note);
    await userEvent.type(note, "After the run");
    await userEvent.click(within(form).getByRole("button", { name: "Save" }));

    await within(toastRegion()).findByText("Reading updated");
    await expect(api.requests).toEqual([
      { id: stored.recording.id, expectedVersion: 2, note: "After the run" },
    ]);
    const reading = await canvas.findByRole("button", { name: /After the run/ });
    await waitFor(() => expect(reading).toHaveFocus());
    await expect(canvas.queryByRole("form", { name: "Edit reading" })).toBeNull();
  },
});

// Correcting the value and the note corrects the reading, then its recording, each against the
// version shown.
export const EditValueAndNote = meta.story({
  beforeEach: ({ msw }) => {
    api = fakeApi(stored);
    msw.use(...api.handlers);
  },
  play: async ({ canvas }) => {
    const form = await openEditor(canvas);
    const value = within(form).getByRole("textbox", { name: "Weight" });
    await userEvent.clear(value);
    await userEvent.type(value, "80.9");
    await userEvent.type(within(form).getByRole("textbox", { name: "Note (optional)" }), "!");
    await userEvent.click(within(form).getByRole("button", { name: "Save" }));

    await within(toastRegion()).findByText("Reading updated");
    await expect(api.requests).toEqual([
      { id: stored.id, expectedVersion: 3, value: { value: 80.9, unit: "kg" } },
      { id: stored.recording.id, expectedVersion: 2, note: "Fasted!" },
    ]);
    await expect(await canvas.findByRole("button", { name: /^80\.9 kg/ })).toBeVisible();
  },
});

// Esc cancels: nothing is sent, and focus returns to the reading.
export const EscCancels = meta.story({
  beforeEach: ({ msw }) => {
    api = fakeApi(stored);
    msw.use(...api.handlers);
  },
  play: async ({ canvas }) => {
    const form = await openEditor(canvas);
    await userEvent.type(within(form).getByRole("textbox", { name: "Weight" }), "9");

    await userEvent.keyboard("{Escape}");

    await expect(canvas.queryByRole("form", { name: "Edit reading" })).toBeNull();
    await expect(canvas.getByRole("button", { name: /^81\.6 kg/ })).toHaveFocus();
    await expect(api.requests).toEqual([]);
  },
});

// A value is checked against the limits before it is sent.
export const ValueOutsideLimits = meta.story({
  beforeEach: ({ msw }) => {
    api = fakeApi(stored);
    msw.use(...api.handlers);
  },
  play: async ({ canvas }) => {
    const form = await openEditor(canvas);
    const value = within(form).getByRole("textbox", { name: "Weight" });
    await userEvent.clear(value);
    await userEvent.type(value, "500");

    await userEvent.click(within(form).getByRole("button", { name: "Save" }));

    await expect(value).toHaveAccessibleDescription("Enter a value from 20.0 kg to 400.0 kg.");
    await expect(api.requests).toEqual([]);
  },
});

// A rule the server enforces is shown inline on its field, never as a toast.
export const RuleViolation = meta.story({
  beforeEach: ({ msw }) => {
    api = fakeApi(stored, () =>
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
    await expect(api.requests).toEqual([
      { id: stored.recording.id, expectedVersion: 2, takenAt: "2026-02-28T03:30:00.000Z" },
    ]);
    await expect(within(toastRegion()).queryByRole("listitem")).toBeNull();
  },
});

// Saving over a newer version fails with a reload prompt; Reload shows the newer reading.
export const Conflict = meta.story({
  beforeEach: ({ msw }) => {
    api = fakeApi(stored, () => failed("conflict", 409, { currentVersion: 4 }));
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
    api.replace({ ...stored, note: "Changed elsewhere", version: 4 });
    await userEvent.click(within(region).getByRole("button", { name: "Reload" }));

    await expect(await canvas.findByRole("button", { name: /Changed elsewhere/ })).toBeVisible();
    await expect(canvas.queryByRole("form", { name: "Edit reading" })).toBeNull();
  },
});

// Any other failure keeps the form and raises a sticky toast with Retry.
export const SaveFailed = meta.story({
  beforeEach: ({ msw }) => {
    api = fakeApi(stored, () => failed("internal", 500));
    msw.use(...api.handlers);
  },
  play: async ({ canvas }) => {
    const form = await openEditor(canvas);
    await userEvent.type(within(form).getByRole("textbox", { name: "Note (optional)" }), "!");
    await userEvent.click(within(form).getByRole("button", { name: "Save" }));

    const region = toastRegion();
    await within(region).findByText("Something went wrong. Nothing was saved.");
    await userEvent.click(within(region).getByRole("button", { name: "Retry" }));

    await waitFor(() => expect(api.requests).toHaveLength(2));
    await expect(api.requests[1]).toEqual(api.requests[0]);
    await expect(canvas.getByRole("form", { name: "Edit reading" })).toBeVisible();
  },
});

// Delete asks first; once confirmed the reading is gone.
export const Delete = meta.story({
  beforeEach: ({ msw }) => {
    api = fakeApi(stored);
    msw.use(...api.handlers);
  },
  play: async ({ canvas }) => {
    const form = await openEditor(canvas);
    await userEvent.click(within(form).getByRole("button", { name: "Delete" }));

    const dialog = await within(document.body).findByRole("alertdialog", {
      name: "Delete this reading?",
    });
    await expect(dialog).toHaveTextContent("81.6 kg on Feb 28, 2026. This can't be undone.");
    await userEvent.click(within(dialog).getByRole("button", { name: "Delete" }));

    await within(toastRegion()).findByText("Reading deleted");
    await expect(api.requests).toEqual([{ id: stored.id, expectedVersion: 3 }]);
    await expect(
      await canvas.findByText("Readings you log with Quick log appear here."),
    ).toBeVisible();
    await expect(canvas.getByRole("heading", { name: "Readings" })).toHaveFocus();
  },
});

// Esc in the delete confirm closes only the confirm; the edit stays open.
export const DeleteCancelled = meta.story({
  beforeEach: ({ msw }) => {
    api = fakeApi(stored);
    msw.use(...api.handlers);
  },
  play: async ({ canvas }) => {
    const form = await openEditor(canvas);
    const trigger = within(form).getByRole("button", { name: "Delete" });
    await userEvent.click(trigger);
    await within(document.body).findByRole("alertdialog");

    await userEvent.keyboard("{Escape}");

    await waitFor(() => expect(within(document.body).queryByRole("alertdialog")).toBeNull());
    await expect(canvas.getByRole("form", { name: "Edit reading" })).toBeVisible();
    await waitFor(() => expect(trigger).toHaveFocus());
    await expect(api.requests).toEqual([]);
  },
});
