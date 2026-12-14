import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ClientProvider, createClient } from "@wellkin/client";
import { coreCatalogue, createTextRenderer } from "@wellkin/core";
import { TextProvider } from "@wellkin/core/web";
import { HttpResponse, http, type HttpHandler } from "msw";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { z } from "zod";
import preview from "../../../../.storybook/preview.tsx";
import { StoryTimeZone } from "../../../../.storybook/time-zones.ts";
import { biometricsMessages } from "../../messages.ts";
import { isRecorded } from "./display.ts";
import { edgeReadings, measureList, readingOf, seedReadingOutputs } from "../../seed.ts";
import { ReadingsByDay } from "./readings-by-day.tsx";

const LIST_READINGS = "/api/capabilities/modules/biometrics/listReadings";

const listBody = z.object({
  to: z.string().optional(),
  cursor: z.string().optional(),
  limit: z.number(),
});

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
        </TextProvider>
      </ClientProvider>
    </QueryClientProvider>
  );
}

type Reading = ReturnType<typeof readingOf>;

const ok = (value: unknown) => HttpResponse.json({ ok: true, value });
const failure = () =>
  HttpResponse.json({ ok: false, error: { code: "internal", message: "Failed" } }, { status: 500 });

/** A fake `listReadings` answer over `readings`: newest first, honouring `to`, `cursor`, `limit`. */
async function answerList(readings: Reading[], request: Request): Promise<Response> {
  const { to, cursor, limit } = listBody.parse(await request.json());
  const matching = readings
    .toSorted((a, b) => b.takenAt.localeCompare(a.takenAt))
    .filter(({ takenAt }) => to === undefined || takenAt < to);
  // The fake's cursor is an offset; the real one is opaque.
  const start = cursor === undefined ? 0 : Number(cursor);
  const end = start + limit;
  return ok({
    items: matching.slice(start, end),
    nextCursor: end < matching.length ? String(end) : null,
  });
}

const listReadings = (readings: Reading[]): HttpHandler =>
  http.post(LIST_READINGS, ({ request }) => answerList(readings, request));

const meta = preview.meta({ title: "Biometrics/Readings by day", component: Readings });

const dayHeadings = (region: HTMLElement) =>
  within(region)
    .getAllByRole("heading", { level: 4 })
    .map((heading) => heading.textContent);

// Days in the user's timezone, newest first; times only on a day with more than one reading.
export const Default = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(
      listReadings([
        readingOf("weight", 81.64, "2026-02-28T20:00:00.000Z", { note: "After the holiday" }),
        readingOf("weight", 82.1, "2026-02-28T02:15:00.000Z"),
        readingOf("weight", 82.4, "2026-02-28T08:00:00.000Z"),
        readingOf("weight", 82.9, "2026-02-20T08:00:00.000Z"),
      ]),
    );
  },
  play: async ({ canvas }) => {
    const region = await canvas.findByRole("region", { name: "Readings" });
    await waitFor(() =>
      expect(dayHeadings(region)).toEqual(["Mar 1, 2026", "Feb 28, 2026", "Feb 20, 2026"]),
    );
    // In page order: the Mar 1 reading, the two of Feb 28 (timed), then Feb 20.
    const items = within(region).getAllByRole("listitem");
    await expect(items.map((item) => item.textContent)).toEqual([
      expect.stringMatching(/^81\.6 kg\s*After the holiday$/),
      expect.stringMatching(/^82\.4 kg\s*1:45\sPM$/),
      expect.stringMatching(/^82\.1 kg\s*8:00\sAM$/),
      "82.9 kg",
    ]);
    await expect(within(region).queryByRole("button", { name: "Show earlier days" })).toBeNull();
  },
});

// A long history loads a page of whole days; "Show earlier days" loads the next.
export const ShowEarlierDays = meta.story({
  beforeEach: ({ msw }) => {
    const readings = [];
    // 30 days with two readings each: more than one page.
    for (let day = 1; day <= 30; day += 1) {
      const date = `2026-01-${String(day).padStart(2, "0")}`;
      readings.push(readingOf("weight", 80, `${date}T02:00:00.000Z`));
      readings.push(readingOf("weight", 80.5, `${date}T12:00:00.000Z`));
    }
    msw.use(listReadings(readings));
  },
  play: async ({ canvas }) => {
    const region = await canvas.findByRole("region", { name: "Readings" });
    const more = await within(region).findByRole("button", { name: "Show earlier days" });
    await expect(dayHeadings(region).at(0)).toBe("Jan 30, 2026");
    await expect(dayHeadings(region)).not.toContain("Jan 1, 2026");

    await userEvent.click(more);

    await waitFor(() => expect(dayHeadings(region)).toHaveLength(30));
    await expect(dayHeadings(region).at(-1)).toBe("Jan 1, 2026");
    await expect(within(region).queryByRole("button", { name: "Show earlier days" })).toBeNull();
  },
});

// Before the first reading.
export const Empty = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(listReadings([]));
  },
  play: async ({ canvas }) => {
    const region = await canvas.findByRole("region", { name: "Readings" });
    await expect(
      await within(region).findByText("Readings you log with Quick log appear here."),
    ).toBeVisible();
    await expect(within(region).queryByRole("list")).toBeNull();
  },
});

// A failed load says so in place, with Try again.
export const LoadFailed = meta.story({
  beforeEach: ({ msw }) => {
    let attempts = 0;
    const readings = [readingOf("weight", 81.6, "2026-02-27T08:00:00.000Z")];
    msw.use(
      http.post(LIST_READINGS, ({ request }) => {
        attempts += 1;
        return attempts === 1 ? failure() : answerList(readings, request);
      }),
    );
  },
  play: async ({ canvas }) => {
    const region = await canvas.findByRole("region", { name: "Readings" });
    const alert = await within(region).findByRole("alert");
    await expect(alert).toHaveTextContent("Couldn't load readings. Your data is safe.");

    await userEvent.click(within(alert).getByRole("button", { name: "Try again" }));

    await expect(await within(region).findByText("81.6 kg")).toBeVisible();
    await expect(within(region).queryByRole("alert")).toBeNull();
  },
});

// The Edge persona's weight readings, from the same builder the dev seed uses: values at both
// limits and a note at full length.
export const EdgePersona = meta.story({
  beforeEach: ({ msw }) => {
    const anchor = new Date("2026-03-01T09:30:00Z");
    const story = edgeReadings({ anchor, timeZone: StoryTimeZone.StJohns, seed: 5 });
    msw.use(
      listReadings(seedReadingOutputs(story, anchor).filter(({ measure }) => measure === "weight")),
    );
  },
  play: async ({ canvas }) => {
    const region = await canvas.findByRole("region", { name: "Readings" });
    await expect(await within(region).findByText("400.0 kg")).toBeVisible();
    await expect(within(region).getByText("20.0 kg")).toBeVisible();
    await expect(within(region).getByText(/^Weighed after a long café ride/)).toBeVisible();
  },
});
