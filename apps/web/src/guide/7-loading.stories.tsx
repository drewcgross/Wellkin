// UI_COMPOSITION_BEHAVIOUR.md section 7, Loading, illustrated for the companion in
// docs/reference/ui-composition. Each story is one image: its play leaves the screen as shot.
import { measurementList } from "@wellkin/biometrics/seed";
import { delay, HttpResponse, http } from "msw";
import { expect, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { LAZY_LOAD_TIMEOUT_MS } from "../../../../.storybook/lazy-load.ts";
import { frameHandlers } from "../frame/app-frame.fixtures.tsx";
import { drawn } from "./drawn.fixtures.tsx";
import { GuideApp } from "./guide.fixtures.tsx";

const API = "/api/capabilities/modules/biometrics";

/** An answer that never arrives, so what asked for it stays loading. */
const pending = async () => {
  await delay("infinite");
  return HttpResponse.json({ ok: true, value: null });
};

const meta = preview.meta({
  title: "Guide/7 Application states and feedback/Loading",
  component: GuideApp,
  parameters: { layout: "fullscreen" },
  args: { path: "/biometrics/measurements/waist" },
  beforeEach: ({ msw }) => {
    // Ada's measurements have arrived; her readings are still on their way, and stay so.
    msw.use(
      http.post(`${API}/listMeasurements`, () =>
        HttpResponse.json({ ok: true, value: measurementList({}, ["weight", "waist"]) }),
      ),
      http.post(`${API}/listReadings`, pending),
      http.post(`${API}/metricValues`, pending),
      ...frameHandlers(),
    );
  },
});

/** Waist's detail, once the app has drawn it. */
const waistDetail = async (canvas: ReturnType<typeof within>) =>
  within(await canvas.findByRole("region", { name: "Waist" }, { timeout: LAZY_LOAD_TIMEOUT_MS }));

/**
 * Waist's readings loading: the page keeps its shape, the list and the detail's heading in place,
 * and where values will go nothing shows yet, so nothing could pass for a reading.
 */
export const Correct = meta.story({
  play: async ({ canvas }) => {
    const detail = await waistDetail(canvas);
    await expect(detail.getByRole("heading", { level: 2, name: "Waist" })).toBeVisible();
    await expect(canvas.getByRole("navigation", { name: "Measurements" })).toBeVisible();
    // No value, unit or reading shows before one has arrived.
    await expect(detail.queryByText(/\d+(\.\d+)? cm/)).toBeNull();
    await expect(detail.queryByText("Latest reading")).toBeNull();
  },
});

/**
 * Avoid: a placeholder value that could pass for data. While Waist's readings load, the detail
 * already shows a latest reading of 0.0 cm, which Ada can't tell from a real one. The app shows
 * nothing there until a reading arrives; the play draws the placeholder in its place.
 */
export const AvoidPlaceholderValue = meta.story({
  play: async ({ canvas }) => {
    const detail = await waistDetail(canvas);
    const readings = detail.getByRole("heading", { level: 3, name: "Readings" }).closest("section");
    if (readings === null) throw new Error("The detail's readings are a section");
    readings.before(
      drawn(
        <div className="card flex flex-col gap-1 p-6">
          <p className="text-text-muted text-sm">Latest reading</p>
          <p className="text-text-strong text-5xl font-bold">
            0.0 <span className="text-text-muted text-2xl font-normal">cm</span>
          </p>
        </div>,
      ),
    );
    await expect(detail.getByText("Latest reading")).toBeVisible();
    await expect(detail.getByText(/^0\.0/)).toBeVisible();
  },
});
