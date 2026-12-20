// UI_COMPOSITION_BEHAVIOUR.md section 7, Loading, illustrated for the companion in
// docs/reference/ui-composition. Each story is one image: its play leaves the screen as shot.
import { measurementList } from "@wellkin/biometrics/seed";
import { delay, http } from "msw";
import { expect, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { LAZY_LOAD_TIMEOUT_MS } from "../../../../.storybook/lazy-load.ts";
import { frameHandlers } from "../frame/app-frame.fixtures.tsx";
import { BIOMETRICS_API, ok } from "./api.fixtures.ts";
import { drawn } from "./drawn.fixtures.tsx";
import { GuideApp } from "./guide.fixtures.tsx";

/** An answer that never arrives, so what asked for it stays loading. */
const pending = async () => {
  await delay("infinite");
  return ok(null);
};

const meta = preview.meta({
  title: "Guide/7 Application states and feedback/Loading",
  component: GuideApp,
  parameters: { layout: "fullscreen" },
  args: { path: "/biometrics/measurements/waist" },
  beforeEach: ({ msw }) => {
    // Ada's measurements have arrived; her readings are still on their way, and stay so.
    msw.use(
      http.post(`${BIOMETRICS_API}/listMeasurements`, () =>
        ok(measurementList({}, ["weight", "waist"])),
      ),
      http.post(`${BIOMETRICS_API}/listReadings`, pending),
      http.post(`${BIOMETRICS_API}/metricValues`, pending),
      ...frameHandlers(),
    );
  },
});

/** Waist's detail, once the app has drawn it. */
const waistDetail = async (canvas: ReturnType<typeof within>) =>
  within(await canvas.findByRole("region", { name: "Waist" }, { timeout: LAZY_LOAD_TIMEOUT_MS }));

/** The detail's two loading spinners, once their delay has passed: the summary's, then the readings'. */
async function spinners(detail: ReturnType<typeof within>) {
  const readings = detail.getByRole("region", { name: "Readings" });
  await expect(await within(readings).findByRole("status", { name: "Loading" })).toBeVisible();
  const all = await detail.findAllByRole("status", { name: "Loading" });
  const summary = all.find((status: HTMLElement) => !readings.contains(status));
  if (summary === undefined) throw new Error("The summary shows its own spinner");
  return { summary, readings };
}

/**
 * Waist's readings loading: the page keeps its shape, the list and the detail's heading in place.
 * The summary and the readings each show the shared loading spinner, once loading has taken long
 * enough to notice, and nothing could pass for a reading.
 */
export const Correct = meta.story({
  play: async ({ canvas }) => {
    const detail = await waistDetail(canvas);
    await expect(detail.getByRole("heading", { level: 2, name: "Waist" })).toBeVisible();
    await expect(canvas.getByRole("navigation", { name: "Measurements" })).toBeVisible();
    const { summary } = await spinners(detail);
    await expect(summary).toBeVisible();
    // No value, unit or reading shows before one has arrived, and nothing says there are none.
    await expect(detail.queryByText(/\d+(\.\d+)? cm/)).toBeNull();
    await expect(detail.queryByText("Latest reading")).toBeNull();
    await expect(detail.queryByText("No readings yet")).toBeNull();
  },
});

/**
 * Avoid: a placeholder value that could pass for data. While Waist's readings load, the detail
 * already shows a latest reading of 0.0 cm, which Ada can't tell from a real one. The app shows
 * its loading spinner there until a reading arrives; the play draws the placeholder in its place.
 */
export const AvoidPlaceholderValue = meta.story({
  play: async ({ canvas }) => {
    const detail = await waistDetail(canvas);
    const { summary } = await spinners(detail);
    const room = summary.parentElement;
    if (room === null) throw new Error("The summary's spinner sits in its room");
    room.before(
      drawn(
        <div className="card flex flex-col gap-1 p-6">
          <p className="text-text-muted text-sm">Latest reading</p>
          <p className="text-text-strong text-5xl font-bold">
            0.0 <span className="text-text-muted text-2xl font-normal">cm</span>
          </p>
        </div>,
      ),
    );
    room.style.display = "none";
    await expect(detail.getByText("Latest reading")).toBeVisible();
    await expect(detail.getByText(/^0\.0/)).toBeVisible();
  },
});
