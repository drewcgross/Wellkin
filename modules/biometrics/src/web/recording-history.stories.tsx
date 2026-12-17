import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ClientProvider, createClient } from "@wellkin/client";
import { coreCatalogue, createTextRenderer } from "@wellkin/core";
import { ClockProvider, TextProvider } from "@wellkin/core/web";
import { HttpResponse, http } from "msw";
import { expect, userEvent, within } from "storybook/test";
import { z } from "zod";
import preview from "../../../../.storybook/preview.tsx";
import { storyClock } from "../../../../.storybook/story-clock.ts";
import { readAloud } from "../../../../.storybook/read-aloud.ts";
import { StoryTimeZone } from "../../../../.storybook/time-zones.ts";
import { biometricsMessages } from "../../messages.ts";
import { measurementList, readingOf, recordingOf } from "../../seed.ts";
import { RecordingHistory } from "./recording-history.tsx";
import { StoryFormats } from "../../../../.storybook/date-time-formats.ts";

const LIST_RECORDINGS = "/api/capabilities/modules/biometrics/listRecordings";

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
        <ClockProvider clock={storyClock}>
          <TextProvider render={renderText}>
            <RecordingHistory measurements={measurements} prefs={prefs} />
          </TextProvider>
        </ClockProvider>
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

const dayHeadings = (canvas: ReturnType<typeof within>) =>
  canvas.getAllByRole("heading", { level: 3 }).map((heading: HTMLElement) => heading.textContent);

// Newest collected first, under the day each was collected in the user's timezone. Each row leads
// with the measurement, then its time, then the value in the user's unit, then Correct and its note.
export const Default = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(listRecordings(twoRecordings));
  },
  play: async ({ canvas }) => {
    const [fasted, single] = await canvas.findAllByRole("article");
    await expect(dayHeadings(canvas)).toEqual(["Feb 28", "Feb 20"]);
    await expect(fasted).toHaveAccessibleName("Feb 28, 8:00 AM");
    await expect(fasted).toHaveTextContent(/Weight8:00 AM81\.6 kgWaist90\.0 cmCorrectFasted$/);
    await expect(single).toHaveTextContent(/Body fat8:00 PM22\.4%Correct$/);
    await expect(
      within(single!).getByRole("button", { name: "Correct" }),
    ).toHaveAccessibleDescription("Feb 20, 8:00 PM");
  },
});

// A scale's value reads "N / max", read aloud "N out of max": a screen reader would say "slash".
export const Scale = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(listRecordings([recordingOf([readingOf("pain", 3, "2026-02-28T02:15:00.000Z")])]));
  },
  play: async ({ canvas }) => {
    const [recording] = await canvas.findAllByRole("article");
    if (!recording) throw new Error("Expected a recording");
    await expect(within(recording).getByText("3 / 10")).toBeVisible();
    await expect(readAloud(recording)).toMatch(/Pain\s*3 out of 10\s*Correct$/);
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
    await expect(canvas.getByRole("article")).toHaveTextContent(/Body fat8:00 PM22\.4%/);

    await userEvent.click(within(editor).getByRole("button", { name: "Cancel" }));
    await expect(canvas.queryByRole("form", { name: "Correct recording" })).toBeNull();
    await expect(canvas.getAllByRole("article")).toHaveLength(2);
  },
});

const box = (element: HTMLElement) => element.getBoundingClientRect();

// On a wide screen a row spans the list: the measurement leads, the time follows, and the value sits at
// the far end, before Correct.
export const Wide = meta.story({
  decorators: [
    (Story) => (
      <div style={{ width: 1000 }}>
        <Story />
      </div>
    ),
  ],
  beforeEach: ({ msw }) => {
    msw.use(listRecordings(twoRecordings));
  },
  play: async ({ canvas }) => {
    const [, single] = await canvas.findAllByRole("article");
    const row = within(single!);
    const measurement = box(row.getByText("Body fat"));
    const time = box(row.getByText("8:00 PM"));
    const value = box(row.getByText("22.4%"));
    const correct = box(row.getByRole("button", { name: "Correct" }));
    const article = box(single!);
    await expect(measurement.right).toBeLessThan(time.left);
    await expect(time.right).toBeLessThan(value.left);
    await expect(value.right).toBeLessThanOrEqual(correct.left);
    await expect(value.left).toBeGreaterThan(article.left + article.width * 0.75);
    await expect(article.right - correct.right).toBeLessThan(32);
    // One line: the time and value sit level with the measurement.
    await expect(Math.abs(time.top - measurement.top)).toBeLessThan(8);
    await expect(Math.abs(value.top - measurement.top)).toBeLessThan(8);
  },
});

// On a phone a row keeps its value at the right, the time below the measurement.
export const NarrowRow = meta.story({
  decorators: [
    (Story) => (
      <div style={{ width: 300 }}>
        <Story />
      </div>
    ),
  ],
  beforeEach: ({ msw }) => {
    msw.use(listRecordings(twoRecordings));
  },
  play: async ({ canvas }) => {
    const [, single] = await canvas.findAllByRole("article");
    const row = within(single!);
    const measurement = box(row.getByText("Body fat"));
    const time = box(row.getByText("8:00 PM"));
    const value = box(row.getByText("22.4%"));
    await expect(time.top).toBeGreaterThan(measurement.top);
    await expect(Math.abs(value.top - measurement.top)).toBeLessThan(8);
    await expect(value.left).toBeGreaterThan(measurement.right);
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

    await expect(await canvas.findByRole("heading", { name: "Jan 1" })).toBeVisible();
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
