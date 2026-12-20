// UI_COMPOSITION.md section 5, Dashboard, illustrated for the companion in
// docs/reference/ui-composition. Each story is one image: its play leaves the screen as shot.
import { measurementList, metricPointsOf, readingOf, readingPage } from "@wellkin/biometrics/seed";
import { goalPage, metricList } from "@wellkin/goals/seed";
import { Dashboard, DashboardCardFrame, DashboardCards, TextLink } from "@wellkin/core/web";
import { http } from "msw";
import { expect, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { frameHandlers } from "../frame/app-frame.fixtures.tsx";
import { API, field, ok } from "./api.fixtures.ts";
import { GuideApp } from "./guide.fixtures.tsx";
import { weightGoalAt, weightTrend } from "./weight.fixtures.ts";

// Ada's weight easing down over the last 90 days, and one waist reading from the day before the
// story clock's Mar 1, 2026: enough for a summary with a trend and a second row.
const readings = [...weightTrend, readingOf("waist", 88.5, "2026-02-28T07:30:00.000Z")];

// One active goal on weight, its current value the latest reading above.
const weightGoal = weightGoalAt("2026-02-27T07:30:00.000Z");

/** What Home's Biometrics and Goals cards read, over `readings` and `weightGoal`. */
const homeCardHandlers = () => [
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

const meta = preview.meta({
  title: "Guide/5 Page composition patterns/Dashboard",
  component: GuideApp,
  parameters: { layout: "fullscreen" },
  args: { path: "/" },
  beforeEach: ({ msw }) => {
    // First match wins: these answer before the frame's empty Biometrics.
    msw.use(...homeCardHandlers(), ...frameHandlers());
  },
});

/**
 * Home: a heading, then each module's card with its latest values and one way in, View all beside
 * its title. Two to a row on a wide screen; stacked in the same order on a narrow one.
 */
export const Correct = meta.story({
  play: async ({ canvas }) => {
    await canvas.findByRole("heading", { level: 1, name: "Hello, Ada" });
    const biometrics = canvas.getByRole("region", { name: "Biometrics" });
    const weight = await within(biometrics).findByRole("link", { name: /Weight/ });
    await expect(weight).toHaveTextContent("81.6 kg");
    await expect(
      within(biometrics).getByRole("link", { name: "View all measurements" }),
    ).toBeVisible();
    const goals = canvas.getByRole("region", { name: "Goals" });
    const goal = await within(goals).findByRole("link", { name: /Weight/ });
    await expect(goal).toHaveTextContent("1.6 kg to go");
  },
});

/** Home with cards that hold nothing but a link. */
function OnlyLinks() {
  return (
    <Dashboard>
      <h1 className="text-3xl">Hello, Ada</h1>
      <DashboardCards columns={2}>
        <li>
          <DashboardCardFrame title="Biometrics">
            <TextLink to="/biometrics" chevron>
              Open Biometrics
            </TextLink>
          </DashboardCardFrame>
        </li>
        <li>
          <DashboardCardFrame title="Goals">
            <TextLink to="/goals" chevron>
              Open Goals
            </TextLink>
          </DashboardCardFrame>
        </li>
      </DashboardCards>
    </Dashboard>
  );
}

/**
 * Avoid: a card that only links, with no summary. Home tells Ada nothing until she leaves it, so
 * the dashboard is a menu, not a glance at what matters now.
 */
export const AvoidCardThatOnlyLinks = meta.story({
  args: { page: <OnlyLinks /> },
  play: async ({ canvas }) => {
    await canvas.findByRole("heading", { level: 1, name: "Hello, Ada" });
    for (const name of ["Biometrics", "Goals"]) {
      const card = canvas.getByRole("region", { name });
      // The card's title and its link are all it holds.
      await expect(card).toHaveTextContent(new RegExp(`^${name}Open ${name}$`));
      await expect(within(card).getAllByRole("link")).toHaveLength(1);
    }
  },
});
