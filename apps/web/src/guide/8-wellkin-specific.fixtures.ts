// Section 8's Guide stories share these: Ada's readings and recordings, and the API answers behind
// the real Biometrics pages that show them, so each pattern is drawn by the screen that follows it.
import {
  customMeasurementOf,
  derivedValueOf,
  measurementList,
  metricPointsOf,
  readingOf,
  readingPage,
  readingUnder,
  recordingOf,
  trackingGroupOf,
} from "@wellkin/biometrics/seed";
import { HttpResponse, http } from "msw";

const API = "/api/capabilities/modules/biometrics";
const ok = (value: unknown) => HttpResponse.json({ ok: true, value });

type Reading = ReturnType<typeof readingOf>;

/** The string `key` of a request's JSON body, if it has one. */
const field = (body: unknown, key: string): string | undefined => {
  const value: unknown =
    typeof body === "object" && body !== null ? Reflect.get(body, key) : undefined;
  return typeof value === "string" ? value : undefined;
};

/** A unitless measurement of Ada's own: a count, shown bare. */
export const pushUps = customMeasurementOf("Push-ups", "count", { hasReadings: true });

/** A reading in the recording `id`, so readings taken together list as one recording. */
const inRecording = (id: string, reading: Reading, note: string | null = null): Reading => ({
  ...reading,
  recording: { id, version: 1 },
  note,
});

/** The note Ada wrote on her Feb 28 morning recording, word for word. */
export const MORNING_NOTE = "Slept badly, up twice with the baby";

const MORNING = "019ca8bb-b5c0-7000-8000-0000000a0001";
const MORNING_AT = "2026-02-28T07:15:00.000Z";
const EVENING = "019ca8bb-b5c0-7000-8000-0000000a0002";
const EVENING_AT = "2026-02-27T18:40:00.000Z";

// Ada's last three months before the story clock's Mar 1, 2026: her weight easing down and her
// waist edging up, so the cards have a change each way; one morning's check-in with a note, energy
// on its 0 to 10 scale and no pain, a real zero; and an evening's push-ups, a bare count.
export const adaReadings: readonly Reading[] = [
  readingOf("weight", 83.4, "2025-12-04T07:30:00.000Z"),
  readingOf("waist", 87.9, "2025-12-04T07:30:00.000Z"),
  readingOf("weight", 82.9, "2026-01-15T07:30:00.000Z"),
  readingOf("waist", 88.2, "2026-01-15T07:30:00.000Z"),
  readingOf("weight", 82.2, "2026-02-12T07:30:00.000Z"),
  inRecording(EVENING, readingUnder(pushUps, 25, EVENING_AT)),
  inRecording(MORNING, readingOf("weight", 81.6, MORNING_AT), MORNING_NOTE),
  inRecording(MORNING, readingOf("waist", 88.5, MORNING_AT), MORNING_NOTE),
  inRecording(MORNING, readingOf("energy", 7, MORNING_AT), MORNING_NOTE),
  inRecording(MORNING, readingOf("pain", 0, MORNING_AT), MORNING_NOTE),
];

/** Ada's last two recordings alone: the morning's recording and the evening's push-ups. */
export const recentReadings = adaReadings.filter(({ takenAt }) => takenAt >= EVENING_AT);

/** Ada's tracking group for Overview: one measurement of each kind of missing or present value. */
export const heartAndBody = trackingGroupOf("Heart and body", [
  "weight",
  "resting-heart-rate",
  "bmi",
  "pain",
]);

/**
 * The answers that set Overview to show `heartAndBody` rather than Recently recorded; put them
 * before `readingsHandlers`, as the first handler to match answers.
 */
export const heartAndBodyHandlers = () => [
  http.post(`${API}/listTrackingGroups`, () => ok({ items: [heartAndBody] })),
  http.post(`${API}/getOverviewSource`, () => ok({ trackingGroup: heartAndBody.id })),
];

/**
 * Biometrics' read API over `readings`: its measurements, readings, chart points, derived values
 * and recordings, each as the module answers them.
 */
export function readingsHandlers(readings: readonly Reading[] = adaReadings) {
  const recorded = [...new Set(readings.map(({ measurement }) => measurement))];
  const newestFirst = readings.toSorted((a, b) => b.takenAt.localeCompare(a.takenAt));
  const recordingIds = [...new Set(newestFirst.map(({ recording }) => recording.id))];
  const recordings = recordingIds.map((id) =>
    recordingOf(newestFirst.filter(({ recording }) => recording.id === id)),
  );
  return [
    http.post(`${API}/listMeasurements`, () => {
      const list = measurementList({}, recorded);
      return ok({
        items: [...list.items, ...(recorded.includes(pushUps.id) ? [pushUps] : [])],
      });
    }),
    http.post(`${API}/listReadings`, async ({ request }) => {
      const body: unknown = await request.json();
      const measurement = field(body, "measurement");
      const to = field(body, "to");
      return ok(
        readingPage(
          ...newestFirst
            .filter((reading) => measurement === undefined || reading.measurement === measurement)
            .filter((reading) => to === undefined || reading.takenAt < to),
        ),
      );
    }),
    http.post(`${API}/metricValues`, async ({ request }) => {
      const body: unknown = await request.json();
      const metricId = field(body, "metricId");
      const from = field(body, "from");
      return ok(
        metricPointsOf(
          ...readings.filter(
            (reading) =>
              `modules.biometrics.${reading.measurement}` === metricId &&
              (from === undefined || reading.takenAt >= from),
          ),
        ),
      );
    }),
    http.post(`${API}/getDerivedValue`, () => ok(derivedValueOf("bmi", ...readings))),
    http.post(`${API}/listRecordings`, () => ok({ items: recordings, nextCursor: null })),
    // Overview's cards show Recently recorded unless `heartAndBodyHandlers` come first.
    http.post(`${API}/getOverviewSource`, () => ok({ trackingGroup: null })),
  ];
}
