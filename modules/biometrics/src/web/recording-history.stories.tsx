import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ClientProvider, createClient } from "@wellkin/client";
import { coreCatalogue, createTextRenderer } from "@wellkin/core";
import { TextProvider } from "@wellkin/core/web";
import { HttpResponse, http } from "msw";
import { expect, userEvent, within } from "storybook/test";
import { z } from "zod";
import preview from "../../../../.storybook/preview.tsx";
import { StoryTimeZone } from "../../../../.storybook/time-zones.ts";
import { biometricsMessages } from "../../messages.ts";
import { measureList, readingOf, recordingOf } from "../../seed.ts";
import { RecordingHistory } from "./recording-history.tsx";

const LIST_RECORDINGS = "/api/capabilities/modules/biometrics/listRecordings";

// Kathmandu (UTC+5:45, no DST): 02:15 UTC is 08:00 there.
const prefs = { unitSystem: "metric", timeZone: StoryTimeZone.Kathmandu } as const;
const { items: measures } = measureList();

const renderText = createTextRenderer({ bundled: { ...coreCatalogue, ...biometricsMessages } });

function History() {
  return (
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <ClientProvider client={createClient()}>
        <TextProvider render={renderText}>
          <RecordingHistory measures={measures} prefs={prefs} />
        </TextProvider>
      </ClientProvider>
    </QueryClientProvider>
  );
}

type Recording = ReturnType<typeof recordingOf>;

const ok = (value: unknown) => HttpResponse.json({ ok: true, value });
const listBody = z.object({ cursor: z.string().optional(), limit: z.number() });

/** A fake `listRecordings` over `recordings`, newest first; its cursor is an offset. */
const listRecordings = (recordings: Recording[]) =>
  http.post(LIST_RECORDINGS, async ({ request }) => {
    const { cursor, limit } = listBody.parse(await request.json());
    const start = cursor === undefined ? 0 : Number(cursor);
    const end = start + limit;
    return ok({
      items: recordings.slice(start, end),
      nextCursor: end < recordings.length ? String(end) : null,
    });
  });

/** A recording of weight and waist collected at `takenAt`. */
function weightAndWaist(id: string, takenAt: string, note: string | null) {
  const recording = { id, version: 1 };
  return recordingOf([
    readingOf("weight", 81.64, takenAt, { note, recording }),
    readingOf("waist", 90, takenAt, { note, recording }),
  ]);
}

const twoRecordings = [
  weightAndWaist("019ca8bb-b5c0-7000-8000-0000000000a1", "2026-02-28T02:15:00.000Z", "Fasted"),
  recordingOf([readingOf("body-fat", 22.4, "2026-02-20T14:15:00.000Z")]),
];

const meta = preview.meta({ title: "Biometrics/Recording history", component: History });

const recordingHeadings = (canvas: ReturnType<typeof within>) =>
  canvas.getAllByRole("heading", { level: 3 }).map((heading: HTMLElement) => heading.textContent);

// Newest collected first, each with its time in the user's timezone, its readings in the user's
// unit and its note.
export const Default = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(listRecordings(twoRecordings));
  },
  play: async ({ canvas }) => {
    const [fasted, single] = await canvas.findAllByRole("article");
    await expect(recordingHeadings(canvas)).toEqual([
      "Feb 28, 2026, 8:00 AM",
      "Feb 20, 2026, 8:00 PM",
    ]);
    await expect(fasted).toHaveTextContent(/Weight81\.6 kg/);
    await expect(fasted).toHaveTextContent(/Waist90\.0 cm/);
    await expect(fasted).toHaveTextContent(/Fasted/);
    await expect(single).toHaveTextContent(/Body fat22\.4%/);
    await expect(
      within(single!).getByRole("button", { name: "Correct" }),
    ).toHaveAccessibleDescription("Feb 20, 2026, 8:00 PM");
  },
});

// Correct swaps one recording for its editor in place; the others stay listed, and Cancel puts the
// recording back.
export const Correcting = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(listRecordings(twoRecordings));
  },
  play: async ({ canvas }) => {
    const [fasted] = await canvas.findAllByRole("article");
    await userEvent.click(within(fasted!).getByRole("button", { name: "Correct" }));

    const editor = await canvas.findByRole("form", { name: "Correct recording" });
    await expect(within(editor).getByRole("textbox", { name: "Weight" })).toHaveValue("81.6");
    await expect(within(editor).getByRole("textbox", { name: "Note (optional)" })).toHaveValue(
      "Fasted",
    );
    await expect(canvas.getAllByRole("article")).toHaveLength(1);
    await expect(canvas.getByRole("article")).toHaveTextContent(/Body fat22\.4%/);

    await userEvent.click(within(editor).getByRole("button", { name: "Cancel" }));
    await expect(canvas.queryByRole("form", { name: "Correct recording" })).toBeNull();
    await expect(canvas.getAllByRole("article")).toHaveLength(2);
  },
});

// On a phone the list and an open editor fit the width: nothing scrolls sideways.
export const Narrow = meta.story({
  decorators: [
    (Story) => (
      <div data-testid="phone" style={{ width: 360 }}>
        <Story />
      </div>
    ),
  ],
  beforeEach: ({ msw }) => {
    msw.use(listRecordings(twoRecordings));
  },
  play: async ({ canvas }) => {
    const phone = await canvas.findByTestId("phone");
    const fitsWidth = () => {
      const { right } = phone.getBoundingClientRect();
      const overflowing = [...phone.querySelectorAll("*")].filter(
        (element) => element.getBoundingClientRect().right > right,
      );
      return expect(overflowing).toEqual([]);
    };
    const [fasted] = await canvas.findAllByRole("article");
    await fitsWidth();

    await userEvent.click(within(fasted!).getByRole("button", { name: "Correct" }));
    await canvas.findByRole("form", { name: "Correct recording" });
    await fitsWidth();
  },
});

// More than a page: "Show earlier recordings" pages older ones in after the first.
export const Paged = meta.story({
  beforeEach: ({ msw }) => {
    const days = Array.from({ length: 25 }, (_, index) => 25 - index);
    msw.use(
      listRecordings(
        days.map((day) =>
          recordingOf([
            readingOf("weight", 80 + day / 10, `2026-01-${String(day).padStart(2, "0")}T02:15Z`),
          ]),
        ),
      ),
    );
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findAllByRole("article")).toHaveLength(20);

    await userEvent.click(canvas.getByRole("button", { name: "Show earlier recordings" }));

    await expect(await canvas.findByRole("heading", { name: /^Jan 1, 2026/ })).toBeVisible();
    await expect(canvas.getAllByRole("article")).toHaveLength(25);
    await expect(canvas.queryByRole("button", { name: "Show earlier recordings" })).toBeNull();
  },
});

// Before the first recording: says where recordings will appear.
export const Empty = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(listRecordings([]));
  },
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByText("Readings you record appear here, grouped as you recorded them."),
    ).toBeVisible();
    await expect(canvas.queryByRole("article")).toBeNull();
  },
});

// A failed load says so, keeps the user's data safe, and offers Try again.
export const LoadFailed = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(
      http.post(LIST_RECORDINGS, () =>
        HttpResponse.json(
          { ok: false, error: { code: "internal", message: "Failed" } },
          { status: 500 },
        ),
      ),
    );
  },
  play: async ({ canvas }) => {
    const alert = await canvas.findByRole("alert");
    await expect(alert).toHaveTextContent("Couldn't load recordings. Your data is safe.");
    await expect(within(alert).getByRole("button", { name: "Try again" })).toBeVisible();
  },
});
