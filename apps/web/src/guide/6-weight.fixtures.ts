// Section 6's Guide stories share these: Ada's weight readings, a goal on her weight, and the API
// answers the Biometrics and Goals pages showing them read.
import { measurementList, metricPointsOf, readingOf, readingPage } from "@wellkin/biometrics/seed";
import { goalEventsOf, goalOf, goalPage, metricList, pointOf } from "@wellkin/goals/seed";
import { HttpResponse, http } from "msw";

const API = "/api/capabilities";
const WEIGHT = "modules.biometrics.weight";
export const ok = (value: unknown) => HttpResponse.json({ ok: true, value });

/** The string `key` of a request's JSON body, if it has one. */
export const field = (body: unknown, key: string): string | undefined => {
  const value: unknown =
    typeof body === "object" && body !== null ? Reflect.get(body, key) : undefined;
  return typeof value === "string" ? value : undefined;
};

// Ada's weight on four mornings, easing down, newest the day before the story clock's Mar 1, 2026:
// a short readings table, each on its own day, so each reads without a time.
export const weightReadings = [
  readingOf("weight", 81.6, "2026-02-28T07:30:00.000Z", { note: "After a run" }),
  readingOf("weight", 82.1, "2026-02-21T07:30:00.000Z"),
  readingOf("weight", 82.9, "2026-02-14T07:30:00.000Z"),
  readingOf("weight", 83.4, "2026-02-07T07:30:00.000Z"),
];

/** Ada's one active goal: weight at or below 80 kg by the end of June. */
export const weightGoal = goalOf(WEIGHT, "at_most", 80, "2026-01-05T08:00:00.000Z", {
  deadline: "2026-06-30",
  progress: {
    available: true,
    current: pointOf(WEIGHT, 81.6, "2026-02-28T07:30:00.000Z"),
    remaining: { value: 1.6, unit: "kg" },
    met: false,
    firstMetAt: null,
  },
});

/** What Biometrics reads to show Weight with `weightReadings`. */
export const weightHandlers = () => [
  http.post(`${API}/modules/biometrics/listMeasurements`, () =>
    ok(measurementList({}, ["weight"])),
  ),
  http.post(`${API}/modules/biometrics/getOverviewSource`, () => ok({ trackingGroup: null })),
  http.post(`${API}/modules/biometrics/listReadings`, async ({ request }) => {
    const body: unknown = await request.json();
    const to = field(body, "to");
    return ok(
      readingPage(
        ...weightReadings.filter(
          (reading) =>
            reading.measurement === field(body, "measurement") &&
            (to === undefined || reading.takenAt < to),
        ),
      ),
    );
  }),
  http.post(`${API}/modules/biometrics/metricValues`, async ({ request }) =>
    ok(field(await request.json(), "metricId") === WEIGHT ? metricPointsOf(...weightReadings) : []),
  ),
];

/** What Goals reads to show `weightGoal`: its metric, its history and its values. */
export const goalHandlers = () => [
  http.post(`${API}/core/metrics/list`, () => ok(metricList())),
  http.post(`${API}/modules/goals/listGoals`, async ({ request }) => {
    const state = field(await request.json(), "state");
    return ok(state === undefined || state === "active" ? goalPage(weightGoal) : goalPage());
  }),
  http.post(`${API}/modules/goals/getGoal`, () => ok(weightGoal)),
  http.post(`${API}/modules/goals/goalHistory`, () =>
    ok(
      goalEventsOf({
        kind: "created",
        at: "2026-01-05T08:00:00.000Z",
        target: { value: 80, unit: "kg" },
        deadline: "2026-06-30",
      }),
    ),
  ),
  http.post(`${API}/modules/goals/goalValues`, () =>
    ok(weightReadings.map(({ takenAt, value }) => pointOf(WEIGHT, value.value, takenAt))),
  ),
];
