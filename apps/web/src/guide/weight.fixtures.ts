// Guide stories showing Ada's weight share these: her weight readings, her goal on it, and the API
// answers the Biometrics and Goals pages showing them read.
import { measurementList, metricPointsOf, readingOf, readingPage } from "@wellkin/biometrics/seed";
import { goalEventsOf, goalOf, goalPage, metricList, pointOf } from "@wellkin/goals/seed";
import { http } from "msw";
import { API, field, ok } from "./api.fixtures.ts";

type Reading = ReturnType<typeof readingOf>;
type Goal = ReturnType<typeof goalOf>;

/** Weight's metric, as Biometrics offers it to Goals. */
export const WEIGHT_METRIC = "modules.biometrics.weight";

// Ada's weight easing down over the 90 days before the story clock's Mar 1, 2026: enough for a
// summary with a trend, or a goal's chart.
export const weightTrend: readonly Reading[] = [
  readingOf("weight", 84.2, "2025-12-10T07:30:00.000Z"),
  readingOf("weight", 83.4, "2026-01-09T07:30:00.000Z"),
  readingOf("weight", 82.9, "2026-02-08T07:30:00.000Z"),
  readingOf("weight", 81.6, "2026-02-27T07:30:00.000Z"),
];

// Ada's weight on four mornings, easing down, newest the day before the story clock's Mar 1, 2026:
// a short readings table, each on its own day, so each reads without a time.
export const weightReadings: readonly Reading[] = [
  readingOf("weight", 81.6, "2026-02-28T07:30:00.000Z", { note: "After a run" }),
  readingOf("weight", 82.1, "2026-02-21T07:30:00.000Z"),
  readingOf("weight", 82.9, "2026-02-14T07:30:00.000Z"),
  readingOf("weight", 83.4, "2026-02-07T07:30:00.000Z"),
];

/**
 * Ada's one active goal: weight at or below 80 kg by the end of June, set in January, with her
 * latest weight of 81.6 kg, taken at `latestAt`, 1.6 kg away.
 */
export const weightGoalAt = (latestAt: string): Goal =>
  goalOf(WEIGHT_METRIC, "at_most", 80, "2026-01-05T08:00:00.000Z", {
    deadline: "2026-06-30",
    progress: {
      available: true,
      current: pointOf(WEIGHT_METRIC, 81.6, latestAt),
      remaining: { value: 1.6, unit: "kg" },
      met: false,
      firstMetAt: null,
    },
  });

/** Ada's weight goal, its latest value the newest of `weightReadings`. */
export const weightGoal = weightGoalAt("2026-02-28T07:30:00.000Z");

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
    ok(
      field(await request.json(), "metricId") === WEIGHT_METRIC
        ? metricPointsOf(...weightReadings)
        : [],
    ),
  ),
];

/**
 * What Goals reads to show `goal` with its values from `readings`: the metrics, the goal, its
 * history and its values.
 */
export const goalHandlers = (goal = weightGoal, readings = weightReadings) => [
  http.post(`${API}/core/metrics/list`, () => ok(metricList())),
  http.post(`${API}/modules/goals/listGoals`, async ({ request }) => {
    const state = field(await request.json(), "state");
    return ok(state === undefined || state === goal.state ? goalPage(goal) : goalPage());
  }),
  http.post(`${API}/modules/goals/getGoal`, () => ok(goal)),
  http.post(`${API}/modules/goals/goalHistory`, () =>
    ok(
      goalEventsOf({
        kind: "created",
        at: goal.createdAt,
        target: goal.target,
        deadline: goal.deadline,
      }),
    ),
  ),
  http.post(`${API}/modules/goals/goalValues`, async ({ request }) => {
    const from = field(await request.json(), "from");
    return ok(
      readings
        .filter(({ takenAt }) => from === undefined || takenAt >= from)
        .map(({ takenAt, value }) => pointOf(goal.metricId, value.value, takenAt)),
    );
  }),
];
