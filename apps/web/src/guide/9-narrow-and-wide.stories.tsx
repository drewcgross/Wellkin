// UI_COMPOSITION.md section 9, narrow and wide, illustrated for the companion in
// docs/reference/ui-composition. Each story is one image: its play leaves the screen as shot.
import { expect, userEvent, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { LAZY_LOAD_TIMEOUT_MS } from "../../../../.storybook/lazy-load.ts";
import { frameHandlers } from "../frame/app-frame.fixtures.tsx";
import { measurementHandlers } from "./biometrics.fixtures.ts";
import { GuideApp } from "./guide.fixtures.tsx";

const WAIST = "/biometrics/measurements/waist";

const meta = preview.meta({
  title: "Guide/9 Responsive design and accessibility/Narrow and wide",
  component: GuideApp,
  parameters: { layout: "fullscreen" },
  args: { path: WAIST },
  beforeEach: ({ msw }) => {
    // First match wins: these answer before the frame's empty Biometrics.
    msw.use(...measurementHandlers(), ...frameHandlers());
  },
});

type Canvas = ReturnType<typeof within>;

/** Waits for Biometrics' list of measurements. */
const listShown = (canvas: Canvas) =>
  canvas.findByRole("navigation", { name: "Measurements" }, { timeout: LAZY_LOAD_TIMEOUT_MS });

/** Waits for the waist's detail, its latest reading shown. */
async function waistShown(canvas: Canvas) {
  const detail = await canvas.findByRole(
    "region",
    { name: "Waist" },
    { timeout: LAZY_LOAD_TIMEOUT_MS },
  );
  await within(detail).findAllByText(/88\.5/);
  return detail;
}

/** A wide screen shows more side by side: the list of measurements beside the waist's detail. */
export const Correct = meta.story({
  play: async ({ canvas }) => {
    const list = await listShown(canvas);
    const detail = await waistShown(canvas);
    await expect(list).toBeVisible();
    await expect(list.getBoundingClientRect().right).toBeLessThanOrEqual(
      detail.getBoundingClientRect().left,
    );
  },
});

/** Narrow, the panes take turns: first the list alone, at the full width. */
export const Frame1ListNarrow = meta.story({
  globals: { viewport: { value: "mobile1" } },
  args: { path: "/biometrics/measurements" },
  play: async ({ canvas }) => {
    const list = await listShown(canvas);
    await expect(within(list).findByRole("link", { name: /Waist/ })).resolves.toBeVisible();
    await expect(canvas.queryByRole("region", { name: "Waist" })).toBeNull();
  },
});

/**
 * Then, after Ada taps Waist, its detail alone, with a visible way back to the list above it. The
 * detail's own content stacks in reading order.
 */
export const Frame2DetailNarrow = meta.story({
  globals: { viewport: { value: "mobile1" } },
  args: { path: "/biometrics/measurements" },
  play: async ({ canvas }) => {
    const list = await listShown(canvas);
    await userEvent.click(await within(list).findByRole("link", { name: /Waist/ }));
    await waistShown(canvas);
    await expect(list).not.toBeVisible();
    const back = canvas.getByRole("link", { name: "All measurements" });
    await expect(back).toBeVisible();
    await expect(back).toHaveAttribute("href", "/biometrics/measurements");
  },
});

/**
 * Avoid: a shrunken wide layout. The wide screen is drawn whole at a quarter of its size, so its
 * text is too small to read and its controls too small to tap. The screen is the app's own, laid
 * out at 1440 wide and zoomed to fit 390.
 */
export const AvoidShrunkenWideLayout = meta.story({
  globals: { viewport: { value: "mobile1" } },
  render: (args) => (
    <div style={{ width: 1440, zoom: 390 / 1440 }}>
      <GuideApp {...args} />
    </div>
  ),
  play: async ({ canvas }) => {
    const list = await listShown(canvas);
    const detail = await waistShown(canvas);
    // Side by side, as on a wide screen, in a fraction of the width.
    await expect(list.getBoundingClientRect().right).toBeLessThanOrEqual(
      detail.getBoundingClientRect().left,
    );
    await expect(detail.getBoundingClientRect().right).toBeLessThanOrEqual(400);
  },
});
