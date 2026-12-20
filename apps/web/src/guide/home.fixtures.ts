// Guide stories on Home share these: Ada's latest readings and her weight goal, so Home's
// Biometrics and Goals cards show her data rather than nothing.
import { measurementList, metricPointsOf, readingOf, readingPage } from "@wellkin/biometrics/seed";
import { goalPage, metricList } from "@wellkin/goals/seed";
import { http } from "msw";
import { expect, within } from "storybook/test";
import { API, field, ok } from "./api.fixtures.ts";
import { weightGoalAt, weightTrend } from "./weight.fixtures.ts";

// Ada's weight easing down over the last 90 days, and one waist reading from the day before the
// story clock's Mar 1, 2026: enough for a summary with a trend and a second row.
const readings = [...weightTrend, readingOf("waist", 88.5, "2026-02-28T07:30:00.000Z")];

// One active goal on weight, its current value the latest reading above.
const weightGoal = weightGoalAt("2026-02-27T07:30:00.000Z");

/** What Home's Biometrics and Goals cards read, over `readings` and `weightGoal`. */
export const homeCardHandlers = () => [
  http.post(`${API}/modules/biometrics/listMeasurements`, () =>
    ok(measurementList({}, ["weight", "waist"])),
  ),
  http.post(`${API}/modules/biometrics/getOverviewSource`, () => ok({ trackingGroup: null })),
  http.post(`${API}/modules/biometrics/listReadings`, async ({ request }) => {
    const measurement = field(await request.json(), "measurement");
    const newest = readings
      .filter((reading) => reading.measurement === measurement)
      .toSorted((a, b) => b.takenAt.localeCompare(a.takenAt));
    return ok(readingPage(...newest.slice(0, 1)));
  }),
  http.post(`${API}/modules/biometrics/metricValues`, async ({ request }) => {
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
  http.post(`${API}/core/metrics/list`, () => ok(metricList())),
  http.post(`${API}/modules/goals/listGoals`, () => ok(goalPage(weightGoal))),
];

/** Waits until Home's cards show Ada's weight and her goal on it, as `homeCardHandlers` answer. */
export async function homeCardsShown(canvas: ReturnType<typeof within>) {
  const biometrics = canvas.getByRole("region", { name: "Biometrics" });
  await expect(await within(biometrics).findByRole("link", { name: /Weight/ })).toHaveTextContent(
    "81.6 kg",
  );
  const goals = canvas.getByRole("region", { name: "Goals" });
  await expect(await within(goals).findByRole("link", { name: /Weight/ })).toHaveTextContent(
    "1.6 kg to go",
  );
}
