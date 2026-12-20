// UI_COMPOSITION_BEHAVIOUR.md section 6, Saving, illustrated for the companion in
// docs/reference/ui-composition. Each story is one image: its play leaves the screen as shot.
import {
  derivedValueOf,
  measurementList,
  metricPointsOf,
  readingOf,
  readingPage,
  recordingOf,
  trackingGroupOf,
} from "@wellkin/biometrics/seed";
import type { TextDescriptor } from "@wellkin/core";
import {
  ButtonLink,
  DashboardSection,
  DelayedSpinner,
  ModuleHeader,
  Select,
} from "@wellkin/core/web";
import { CircleCheck, Plus } from "lucide-react";
import { delay, HttpResponse, http } from "msw";
import { expect, userEvent, waitFor, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { StoryFormats } from "../../../../.storybook/date-time-formats.ts";
import { LAZY_LOAD_TIMEOUT_MS } from "../../../../.storybook/lazy-load.ts";
import { StoryTimeZone } from "../../../../.storybook/time-zones.ts";
import { frameHandlers } from "../frame/app-frame.fixtures.tsx";
import { GuideApp } from "./guide.fixtures.tsx";

const PREFS_GET = "/api/capabilities/core/prefs/get";
const PREFS_UPDATE = "/api/capabilities/core/prefs/update";
const ok = (value: unknown) => HttpResponse.json({ ok: true, value });

// Ada's saved preferences: metric, so switching to Imperial is the one change each frame makes.
const metric = {
  unitSystem: "metric",
  timeZone: StoryTimeZone.London,
  ...StoryFormats.Default,
  version: 1,
} as const;
const imperial = { ...metric, unitSystem: "imperial", version: 2 } as const;

const meta = preview.meta({
  title: "Guide/6 Interaction patterns/Saving",
  component: GuideApp,
  parameters: { layout: "fullscreen" },
  args: { path: "/account/preferences" },
});

/** Preferences with Imperial chosen in place of the saved Metric, and its save bar. */
async function chooseImperial(canvas: ReturnType<typeof within>) {
  const form = await canvas.findByRole(
    "form",
    { name: "Preferences" },
    { timeout: LAZY_LOAD_TIMEOUT_MS },
  );
  await userEvent.click(await within(form).findByRole("radio", { name: /Imperial/ }));
  return form;
}

/** Frame 1: Ada chose Imperial; the bar says the change isn't saved, beside Discard and Save. */
export const Frame1Unsaved = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(
      http.post(PREFS_GET, () => ok(metric)),
      ...frameHandlers(),
    );
  },
  play: async ({ canvas }) => {
    const form = await chooseImperial(canvas);
    await expect(within(form).getByRole("status")).toHaveTextContent("Unsaved changes");
    await expect(within(form).getByRole("button", { name: "Save" })).toBeEnabled();
    await expect(within(form).getByRole("button", { name: "Discard" })).toBeEnabled();
  },
});

/** Frame 2: Ada pressed Save; until Wellkin keeps the change the bar says it is saving. */
export const Frame2Saving = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(
      http.post(PREFS_GET, () => ok(metric)),
      http.post(PREFS_UPDATE, async () => {
        await delay("infinite");
        return ok(imperial);
      }),
      ...frameHandlers(),
    );
  },
  play: async ({ canvas }) => {
    const form = await chooseImperial(canvas);
    await userEvent.click(within(form).getByRole("button", { name: "Save" }));
    await expect(await within(form).findByRole("button", { name: "Saving…" })).toBeDisabled();
    await expect(within(form).getByRole("status")).toHaveTextContent("Saving changes…");
  },
});

/** Frame 3: Wellkin kept the change; the bar confirms it until the form next changes. */
export const Frame3Saved = meta.story({
  beforeEach: ({ msw }) => {
    let current: typeof metric | typeof imperial = metric;
    msw.use(
      http.post(PREFS_GET, () => ok(current)),
      http.post(PREFS_UPDATE, () => {
        current = imperial;
        return ok(current);
      }),
      ...frameHandlers(),
    );
  },
  play: async ({ canvas }) => {
    const form = await chooseImperial(canvas);
    await userEvent.click(within(form).getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(within(form).getByRole("status")).toHaveTextContent("Preferences saved"),
    );
    await expect(within(form).getByRole("radio", { name: /Imperial/ })).toBeChecked();
    await waitFor(() => expect(within(form).getByRole("button", { name: "Save" })).toBeDisabled());
  },
});

/**
 * Frame 4: the save failed. The bar says why and that nothing was saved, Imperial stays chosen,
 * and Save reads Try again: the way forward.
 */
export const Frame4SaveFailed = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(
      http.post(PREFS_GET, () => ok(metric)),
      http.post(PREFS_UPDATE, () =>
        HttpResponse.json(
          { ok: false, error: { code: "internal", message: "Failed" } },
          { status: 500 },
        ),
      ),
      ...frameHandlers(),
    );
  },
  play: async ({ canvas }) => {
    const form = await chooseImperial(canvas);
    await userEvent.click(within(form).getByRole("button", { name: "Save" }));
    await expect(await within(form).findByRole("button", { name: "Try again" })).toBeEnabled();
    await expect(within(form).getByRole("status")).toHaveTextContent(
      "Something went wrong. Nothing was saved.",
    );
    await expect(within(form).getByRole("radio", { name: /Imperial/ })).toBeChecked();
  },
});

const BIOMETRICS_API = "/api/capabilities/modules/biometrics";
const OVERVIEW = "/biometrics";

/** The string `key` of a request's JSON body, if it has one. */
const field = (body: unknown, key: string): string | undefined => {
  const value: unknown =
    typeof body === "object" && body !== null ? Reflect.get(body, key) : undefined;
  return typeof value === "string" ? value : undefined;
};

// Ada's latest weigh-in and a body fat reading before the story clock's Mar 1, 2026, and one
// tracking group to choose for the cards: enough for a choice whose effect shows at once.
const weighIn = recordingOf([
  readingOf("weight", 81.6, "2026-02-28T07:30:00.000Z"),
  readingOf("waist", 88.5, "2026-02-28T07:30:00.000Z"),
]);
const bodyFat = recordingOf([readingOf("body-fat", 22.5, "2026-02-26T07:30:00.000Z")]);
const recordings = [weighIn, bodyFat];
const readings = recordings.flatMap((recording) => recording.readings);
const bodyComposition = trackingGroupOf("Body composition", ["body-fat", "weight"]);

/** What Biometrics' Overview reads, with the source choice held until Wellkin keeps it. */
const overviewHandlers = () => [
  http.post(PREFS_GET, () => ok(metric)),
  http.post(`${BIOMETRICS_API}/listMeasurements`, () =>
    ok(
      measurementList(
        {},
        readings.map(({ measurement }) => measurement),
      ),
    ),
  ),
  http.post(`${BIOMETRICS_API}/listReadings`, async ({ request }) => {
    const measurement = field(await request.json(), "measurement");
    return ok(readingPage(...readings.filter((reading) => reading.measurement === measurement)));
  }),
  http.post(`${BIOMETRICS_API}/metricValues`, () => ok(metricPointsOf())),
  http.post(`${BIOMETRICS_API}/getDerivedValue`, () => ok(derivedValueOf("bmi", ...readings))),
  http.post(`${BIOMETRICS_API}/listRecordings`, () => ok({ items: recordings, nextCursor: null })),
  http.post(`${BIOMETRICS_API}/listTrackingGroups`, () => ok({ items: [bodyComposition] })),
  http.post(`${BIOMETRICS_API}/getOverviewSource`, () => ok({ trackingGroup: null })),
  http.post(`${BIOMETRICS_API}/setOverviewSource`, async () => {
    await delay("infinite");
    return ok({ trackingGroup: bodyComposition.id });
  }),
];

/**
 * Immediate save: on Biometrics' Overview, Ada chose Body composition for her cards. The choice is
 * kept at once, and until Wellkin confirms it, "Saving…" shows quietly beside it; the cards stay as
 * they were.
 */
export const CorrectImmediateSave = meta.story({
  args: { path: OVERVIEW },
  beforeEach: ({ msw }) => {
    msw.use(...overviewHandlers(), ...frameHandlers());
  },
  play: async ({ canvas }) => {
    const cards = await canvas.findByRole(
      "region",
      { name: "Your measurements" },
      { timeout: LAZY_LOAD_TIMEOUT_MS },
    );
    await userEvent.selectOptions(
      await within(cards).findByRole("combobox", { name: "Show" }),
      "Body composition",
    );
    await expect(await within(cards).findByRole("status")).toHaveTextContent("Saving…");
    await expect(within(cards).getByRole("link", { name: /^Waist/ })).toBeVisible();
  },
});

const label = (key: string): TextDescriptor => ({ key });

// Biometrics' own tabs, so the page reads as its Overview.
const TABS = [
  { to: OVERVIEW, label: label("modules.biometrics.tabs.overview"), end: true },
  { to: "/biometrics/measurements", label: label("modules.biometrics.tabs.measurements") },
  { to: "/biometrics/recordings", label: label("modules.biometrics.tabs.history") },
  { to: "/biometrics/check-ins", label: label("modules.biometrics.tabs.groups") },
];

/** Overview's cards the moment Ada chose Body composition, already marked Saved. */
function SavedBeforeKept() {
  return (
    <div className="flex flex-col gap-6">
      <ModuleHeader
        title={label("modules.biometrics.name")}
        tabs={TABS}
        action={
          <ButtonLink to={`${OVERVIEW}?record=`} variant="secondary" className="shrink-0">
            <Plus aria-hidden className="size-5" />
            Record
          </ButtonLink>
        }
      />
      {/* As wide as Overview keeps its sections. */}
      <div className="max-w-5xl">
        <DashboardSection
          heading={label("modules.biometrics.overview.measurementsTitle")}
          aside={
            <div className="flex items-center gap-2">
              <label htmlFor="source" className="text-text-muted text-sm">
                Show
              </label>
              <Select id="source" className="w-auto" defaultValue={bodyComposition.id}>
                <option value="recent">Recently recorded</option>
                <option value={bodyComposition.id}>Body composition</option>
              </Select>
              <p role="status" className="flex items-center gap-1 text-sm">
                <CircleCheck aria-hidden className="text-success size-4" />
                Saved
              </p>
            </div>
          }
        >
          <DelayedSpinner className="min-h-40" />
        </DashboardSection>
      </div>
    </div>
  );
}

/**
 * Avoid: showing a change as kept before it is. Body composition reads Saved the moment Ada chose
 * it, while Wellkin is still keeping it and its cards are still loading; if the save then fails,
 * the page has told her something that isn't so.
 */
export const AvoidShowingAChangeAsKeptBeforeItIs = meta.story({
  args: { path: OVERVIEW, page: <SavedBeforeKept /> },
  beforeEach: ({ msw }) => {
    msw.use(...frameHandlers());
  },
  play: async ({ canvas }) => {
    const cards = await canvas.findByRole("region", { name: "Your measurements" });
    await expect(within(cards).getByRole("combobox", { name: "Show" })).toHaveDisplayValue(
      "Body composition",
    );
    await expect(await within(cards).findByRole("status", { name: "Loading" })).toBeVisible();
    await expect(within(cards).getByText("Saved")).toBeVisible();
  },
});
