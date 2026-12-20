// UI_COMPOSITION.md section 5, List and detail, illustrated for the companion in
// docs/reference/ui-composition. Each story is one image: its play leaves the screen as shot.
import { measurementList, metricPointsOf, readingOf, readingPage } from "@wellkin/biometrics/seed";
import type { TextDescriptor } from "@wellkin/core";
import { ButtonLink, ListDetailLayout, ModuleHeader } from "@wellkin/core/web";
import { Plus } from "lucide-react";
import { HttpResponse, http } from "msw";
import { NavLink } from "react-router";
import { expect, waitFor, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { LAZY_LOAD_TIMEOUT_MS } from "../../../../.storybook/lazy-load.ts";
import { frameHandlers } from "../frame/app-frame.fixtures.tsx";
import { GuideApp } from "./guide.fixtures.tsx";

const API = "/api/capabilities";
const ok = (value: unknown) => HttpResponse.json({ ok: true, value });
const WEIGHT = "/biometrics/measurements/weight";

/** The string `key` of a request's JSON body, if it has one. */
const field = (body: unknown, key: string): string | undefined => {
  const value: unknown =
    typeof body === "object" && body !== null ? Reflect.get(body, key) : undefined;
  return typeof value === "string" ? value : undefined;
};

// Ada's weight over the last two months before the story clock's Mar 1, 2026, and one reading of
// waist and body fat: three measurements in the list, each with its latest value to choose by.
const readings = [
  readingOf("weight", 83.4, "2026-01-09T07:30:00.000Z"),
  readingOf("weight", 82.9, "2026-02-08T07:30:00.000Z"),
  readingOf("weight", 82.2, "2026-02-18T07:30:00.000Z"),
  readingOf("weight", 81.6, "2026-02-27T07:30:00.000Z"),
  readingOf("waist", 88.5, "2026-02-28T07:30:00.000Z"),
  readingOf("body-fat", 22.5, "2026-02-26T07:30:00.000Z"),
];

/** What the Measurements tab reads, over `readings`. */
const measurementHandlers = () => [
  http.post(`${API}/modules/biometrics/listMeasurements`, () =>
    ok(
      measurementList(
        {},
        readings.map(({ measurement }) => measurement),
      ),
    ),
  ),
  http.post(`${API}/modules/biometrics/listReadings`, async ({ request }) => {
    const measurement = field(await request.json(), "measurement");
    return ok(
      readingPage(
        ...readings
          .filter((reading) => reading.measurement === measurement)
          .toSorted((a, b) => b.takenAt.localeCompare(a.takenAt)),
      ),
    );
  }),
  http.post(`${API}/modules/biometrics/metricValues`, async ({ request }) => {
    const metricId = field(await request.json(), "metricId");
    return ok(
      metricPointsOf(
        ...readings.filter((reading) => `modules.biometrics.${reading.measurement}` === metricId),
      ),
    );
  }),
];

const meta = preview.meta({
  title: "Guide/5 Page composition patterns/List and detail",
  component: GuideApp,
  parameters: { layout: "fullscreen" },
  args: { path: WEIGHT },
  beforeEach: ({ msw }) => {
    // First match wins: these answer before the frame's empty Biometrics.
    msw.use(...measurementHandlers(), ...frameHandlers());
  },
});

/**
 * Biometrics Measurements with Weight chosen: each measurement in the list shows its name and latest
 * value, and Weight's detail sits beside the list, its name heading it.
 */
export const Correct = meta.story({
  play: async ({ canvas }) => {
    const list = await canvas.findByRole(
      "navigation",
      { name: "Measurements" },
      { timeout: LAZY_LOAD_TIMEOUT_MS },
    );
    const weight = within(list).getByRole("link", { name: /^Weight/ });
    await expect(weight).toHaveAttribute("aria-current", "page");
    await waitFor(() => expect(weight).toHaveTextContent("81.6 kg"));
    const detail = canvas.getByRole("region", { name: "Weight" });
    await expect(within(detail).getByRole("heading", { level: 2, name: "Weight" })).toBeVisible();
    await waitFor(() => expect(detail).toHaveTextContent("81.6"));
  },
});

/**
 * The same on a narrow screen, where list and detail take turns: Weight's detail alone, its name
 * heading it, with the way back to the list above.
 */
export const CorrectNarrow = meta.story({
  globals: { viewport: { value: "mobile1" } },
  play: async ({ canvas }) => {
    const detail = await canvas.findByRole(
      "region",
      { name: "Weight" },
      { timeout: LAZY_LOAD_TIMEOUT_MS },
    );
    await expect(canvas.queryByRole("navigation", { name: "Measurements" })).toBeNull();
    await expect(canvas.getByRole("link", { name: "All measurements" })).toBeVisible();
    await expect(within(detail).getByRole("heading", { level: 2, name: "Weight" })).toBeVisible();
    await waitFor(() => expect(detail).toHaveTextContent("81.6"));
  },
});

const label = (key: string): TextDescriptor => ({ key });
const MEASUREMENTS = "/biometrics/measurements";

// Biometrics' own tabs, so the page reads as the Measurements tab.
const TABS = [
  { to: "/biometrics", label: label("modules.biometrics.tabs.overview"), end: true },
  { to: MEASUREMENTS, label: label("modules.biometrics.tabs.measurements") },
  { to: "/biometrics/recordings", label: label("modules.biometrics.tabs.history") },
  { to: "/biometrics/check-ins", label: label("modules.biometrics.tabs.groups") },
];

// Weight's readings, newest first, as the detail lists them.
const WEIGHT_READINGS = [
  ["Feb 27", "81.6 kg"],
  ["Feb 18", "82.2 kg"],
  ["Feb 8", "82.9 kg"],
  ["Jan 9", "83.4 kg"],
] as const;

const itemClass = ({ isActive }: { isActive: boolean }) =>
  `flex flex-col rounded-xl px-3 py-2 no-underline ${isActive ? "bg-accent-surface text-text font-bold" : "text-text-muted"}`;

/** Measurements with Weight chosen, its detail showing its values under no name. */
function UnnamedDetail() {
  return (
    <div className="flex flex-col gap-6">
      <ModuleHeader
        title={label("modules.biometrics.name")}
        tabs={TABS}
        action={
          <ButtonLink to={`${WEIGHT}?record=`} variant="secondary" className="shrink-0">
            <Plus aria-hidden className="size-5" />
            Record
          </ButtonLink>
        }
      />
      <ListDetailLayout
        heading={label("modules.biometrics.measurements")}
        back={{ to: MEASUREMENTS, label: label("modules.biometrics.measurements.backToList") }}
        placeholder={<p>Choose a measurement to see its readings.</p>}
        list={
          <nav aria-label="Measurements" className="card flex flex-col gap-1 p-3">
            <NavLink to={WEIGHT} className={itemClass}>
              <span className="text-text-strong">Weight</span>
              81.6 kg
            </NavLink>
            <NavLink to={`${MEASUREMENTS}/waist`} className={itemClass}>
              <span className="text-text-strong">Waist</span>
              88.5 cm
            </NavLink>
            <NavLink to={`${MEASUREMENTS}/body-fat`} className={itemClass}>
              <span className="text-text-strong">Body fat</span>
              22.5%
            </NavLink>
          </nav>
        }
        detail={
          <div className="flex flex-col gap-6">
            <ButtonLink to={`${WEIGHT}?record=`} className="self-end">
              <Plus aria-hidden className="size-5" />
              Record reading
            </ButtonLink>
            <div className="card flex flex-col gap-1 p-6">
              <p className="text-text-muted">Latest reading</p>
              <p className="text-text-strong text-5xl font-bold">81.6 kg</p>
              <p className="text-text-muted">Feb 27</p>
            </div>
            <ul className="card divide-border flex flex-col divide-y px-4">
              {WEIGHT_READINGS.map(([date, value]) => (
                <li key={date} className="flex justify-between py-3">
                  <span>{date}</span>
                  <span className="font-bold">{value}</span>
                </li>
              ))}
            </ul>
          </div>
        }
      />
    </div>
  );
}

/**
 * Avoid: a detail that doesn't say which item it shows. Weight is chosen, but its detail opens on a
 * value and readings with no name above them, so Ada must check the list to know what she's reading,
 * and on a narrow screen, where the list is gone, nothing tells her.
 */
export const AvoidDetailThatDoesNotSayWhichItem = meta.story({
  args: { page: <UnnamedDetail /> },
  play: async ({ canvas }) => {
    await canvas.findByRole("heading", { level: 1, name: "Biometrics" });
    await expect(canvas.getByText("Latest reading")).toBeVisible();
    await expect(canvas.getByText("Feb 18")).toBeVisible();
    // Nothing on the detail's side names Weight: no heading, no region.
    await expect(canvas.queryByRole("heading", { name: "Weight" })).toBeNull();
    await expect(canvas.queryByRole("region", { name: "Weight" })).toBeNull();
  },
});
