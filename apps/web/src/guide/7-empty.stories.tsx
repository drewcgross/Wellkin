// UI_COMPOSITION_BEHAVIOUR.md section 7, Empty, illustrated for the companion in
// docs/reference/ui-composition. Each story is one image: its play leaves the screen as shot.
import { metricPointsOf, readingPage } from "@wellkin/biometrics/seed";
import { Button } from "@wellkin/core/web";
import { CircleAlert, RefreshCw } from "lucide-react";
import { HttpResponse, http } from "msw";
import { expect, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { LAZY_LOAD_TIMEOUT_MS } from "../../../../.storybook/lazy-load.ts";
import { frameHandlers } from "../frame/app-frame.fixtures.tsx";
import { drawn } from "./drawn.fixtures.tsx";
import { GuideApp } from "./guide.fixtures.tsx";

const API = "/api/capabilities/modules/biometrics";
const ok = (value: unknown) => HttpResponse.json({ ok: true, value });

const meta = preview.meta({
  title: "Guide/7 Application states and feedback/Empty",
  component: GuideApp,
  parameters: { layout: "fullscreen" },
  args: { path: "/biometrics/measurements/waist" },
  beforeEach: ({ msw }) => {
    // Ada hasn't recorded her waist yet: no readings, so nothing to chart.
    msw.use(
      http.post(`${API}/listReadings`, () => ok(readingPage())),
      http.post(`${API}/metricValues`, () => ok(metricPointsOf())),
      ...frameHandlers(),
    );
  },
});

/** Waist's detail, once the app has drawn it. */
const waistDetail = async (canvas: ReturnType<typeof within>) =>
  within(await canvas.findByRole("region", { name: "Waist" }, { timeout: LAZY_LOAD_TIMEOUT_MS }));

/**
 * Waist with no readings yet: the detail says so plainly and that recording one starts it over
 * time, with Record reading above it. Nothing reads as a failure.
 */
export const Correct = meta.story({
  play: async ({ canvas }) => {
    const detail = await waistDetail(canvas);
    await expect(await detail.findByText("No readings yet")).toBeVisible();
    await expect(detail.getByText("Record a reading to start seeing it over time.")).toBeVisible();
    await expect(detail.getByRole("link", { name: "Record reading" })).toBeVisible();
  },
});

/**
 * Avoid: an empty state that reads as a failure. Ada simply hasn't recorded her waist, but the
 * detail warns that her readings couldn't be loaded and offers Try again, as if something broke.
 * The app says No readings yet; the play draws this failure over it.
 */
export const AvoidEmptyAsFailure = meta.story({
  play: async ({ canvas }) => {
    const detail = await waistDetail(canvas);
    const empty = await detail.findByText("No readings yet");
    const card = empty.closest<HTMLElement>(".card");
    if (card === null) throw new Error("The empty state sits in the detail's card");
    // Hidden, not removed: the app still owns them.
    card.hidden = true;
    (await detail.findByText("Readings you record appear here.")).hidden = true;
    card.after(
      drawn(
        <div className="card flex flex-col items-start gap-3 p-6">
          <p className="text-error flex items-center gap-2 font-semibold">
            <CircleAlert aria-hidden className="size-5" />
            Your waist readings couldn't be loaded.
          </p>
          <Button variant="secondary">
            <RefreshCw aria-hidden className="size-5" />
            Try again
          </Button>
        </div>,
      ),
    );
    await expect(detail.getByText("Your waist readings couldn't be loaded.")).toBeVisible();
    await expect(empty).not.toBeVisible();
  },
});
