// The readings table's stories share these: the table over Weight, and a fake of the API it uses.
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ClientProvider, createClient } from "@wellkin/client";
import { coreCatalogue, createTextRenderer } from "@wellkin/core";
import { ClockProvider, TextProvider, Toaster } from "@wellkin/core/web";
import { HttpResponse, http, type HttpHandler } from "msw";
import { MemoryRouter } from "react-router";
import { within } from "storybook/test";
import { z } from "zod";
import { storyClock } from "../../../../.storybook/story-clock.ts";
import { StoryTimeZone } from "../../../../.storybook/time-zones.ts";
import { biometricsMessages } from "../../messages.ts";
import { isRecorded } from "./display.ts";
import { measurementList, type readingOf } from "../../seed.ts";
import { ReadingsTable } from "./readings-table.tsx";
import { StoryFormats } from "../../../../.storybook/date-time-formats.ts";

export const API = "/api/capabilities/modules/biometrics";

const listBody = z.object({
  to: z.string().optional(),
  cursor: z.string().optional(),
  limit: z.number(),
});

export const prefs = {
  unitSystem: "metric",
  timeZone: StoryTimeZone.Kathmandu,
  ...StoryFormats.Default,
} as const;
export const weight = (() => {
  const measurement = measurementList()
    .items.filter(isRecorded)
    .find(({ id }) => id === "weight");
  if (!measurement) throw new Error("The catalogue has no weight measurement");
  return measurement;
})();

const renderText = createTextRenderer({ bundled: { ...coreCatalogue, ...biometricsMessages } });

export function Readings() {
  return (
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <ClientProvider client={createClient()}>
        <ClockProvider clock={storyClock}>
          <TextProvider render={renderText}>
            <MemoryRouter>
              <ReadingsTable measurement={weight} prefs={prefs} />
            </MemoryRouter>
            <Toaster />
          </TextProvider>
        </ClockProvider>
      </ClientProvider>
    </QueryClientProvider>
  );
}

export type Reading = ReturnType<typeof readingOf>;

export const ok = (value: unknown) => HttpResponse.json({ ok: true, value });
export const failure = (code = "internal", status = 500) =>
  HttpResponse.json({ ok: false, error: { code, message: "Failed" } }, { status });

/** A fake `listReadings` answer over `readings`: newest first, honouring `to`, `cursor`, `limit`. */
export async function answerList(readings: Reading[], request: Request): Promise<Response> {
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

export const listReadings = (readings: Reading[]): HttpHandler =>
  http.post(`${API}/listReadings`, ({ request }) => answerList(readings, request));

/** A fake API over `readings` that removes them on `deleteReading`, keeping the requests. */
export function removableReadings(readings: Reading[], answer?: () => Response) {
  let current = readings;
  const requests: unknown[] = [];
  const handlers = [
    http.post(`${API}/listReadings`, ({ request }) => answerList(current, request)),
    http.post(`${API}/deleteReading`, async ({ request }) => {
      const body = z
        .object({ id: z.string(), expectedVersion: z.number() })
        .parse(await request.json());
      requests.push(body);
      if (answer) return answer();
      current = current.filter(({ id }) => id !== body.id);
      return ok({ id: body.id, version: body.expectedVersion + 1, recordingDeleted: true });
    }),
  ];
  return {
    handlers,
    requests,
    /** Stands in for a change made elsewhere. */
    replace: (changed: Reading[]) => {
      current = changed;
    },
  };
}

export const toastRegion = () =>
  within(document.body).getByRole("region", { name: /Notifications/ });

/** The table's reading rows (not its header row), each as its cells' text. */
export const rowsOf = (region: HTMLElement) =>
  within(region)
    .getAllByRole("row")
    .filter((row) => within(row).queryAllByRole("cell").length > 0)
    .map((row) =>
      within(row)
        .getAllByRole("cell")
        .map((cell) => cell.textContent),
    );
