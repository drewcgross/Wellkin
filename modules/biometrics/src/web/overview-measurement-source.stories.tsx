import { toast } from "@wellkin/core/web";
import { expect, userEvent, waitFor, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import { trackingGroupOf } from "../../seed.ts";
import { http } from "msw";
import {
  API,
  api,
  cardNames,
  eveningBodyFat,
  loadedMeasurements,
  morningWeighIn,
  RoutedOverview,
  sourcesSet,
} from "./overview-page.fixtures.tsx";

const meta = preview.meta({
  title: "Biometrics/Overview/Measurement source",
  component: RoutedOverview,
});

const bodyComposition = trackingGroupOf("Body composition", ["body-fat", "hips", "weight"]);
const heartHealth = trackingGroupOf("Heart health", ["waist"]);
const sourcePicker = (region: HTMLElement) =>
  within(region).getByRole("combobox", { name: "Show" });

// Without tracking groups there is nothing to choose: Recently recorded, and no picker.
export const NoTrackingGroups = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...api({ recordings: [morningWeighIn, eveningBodyFat] }));
  },
  play: async ({ canvas }) => {
    const cards = await loadedMeasurements(canvas);
    await expect(cardNames(cards)).toEqual(["Weight", "Waist", "Body fat"]);
    await expect(within(cards).queryByRole("combobox")).toBeNull();
  },
});

/** Lets PickerComesWithTheCards's latest values load. */
let loadReadings = () => {};

// The picker arrives with the cards, not before them: the section fills in with one move.
export const PickerComesWithTheCards = meta.story({
  beforeEach: ({ msw }) => {
    const loaded = new Promise<void>((resolve) => {
      loadReadings = resolve;
    });
    msw.use(
      // Holds each read, then answers nothing, so the handlers after it do.
      http.post(`${API}/listReadings`, async () => {
        await loaded;
      }),
      ...api({ recordings: [morningWeighIn], trackingGroups: [bodyComposition] }),
    );
  },
  play: async ({ canvas }) => {
    const section = await canvas.findByRole("region", { name: "Your measurements" });
    await expect(await within(section).findByRole("status", { name: "Loading" })).toBeVisible();
    await expect(within(section).queryByRole("combobox")).toBeNull();

    loadReadings();
    await loadedMeasurements(canvas);
    await expect(sourcePicker(section)).toBeVisible();
  },
});

// The user picks a tracking group beside the heading: its measurements in its order, the choice
// kept for them; and back to Recently recorded.
export const ChoosesATrackingGroup = meta.story({
  beforeEach: ({ msw }) => {
    sourcesSet.length = 0;
    msw.use(
      ...api({
        recordings: [morningWeighIn, eveningBodyFat],
        trackingGroups: [bodyComposition, heartHealth],
      }),
    );
  },
  play: async ({ canvas }) => {
    const cards = await loadedMeasurements(canvas);
    const picker = sourcePicker(cards);
    await expect(picker).toHaveDisplayValue("Recently recorded");

    await userEvent.selectOptions(picker, "Heart health");
    await waitFor(() => expect(cardNames(cards)).toEqual(["Waist"]));
    await waitFor(() => expect(sourcesSet).toEqual([heartHealth.id]));

    await userEvent.selectOptions(picker, "Recently recorded");
    await waitFor(() => expect(cardNames(cards)).toEqual(["Weight", "Waist", "Body fat"]));
    await waitFor(() => expect(sourcesSet).toEqual([heartHealth.id, null]));
  },
});

// A chosen group shows only its own measurements, in its order: one never recorded says so, with no
// value or trend, and nothing tops the group up.
export const ChosenTrackingGroup = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(
      ...api({
        recordings: [morningWeighIn, eveningBodyFat],
        trackingGroups: [heartHealth, bodyComposition],
        overviewSource: bodyComposition.id,
      }),
    );
  },
  play: async ({ canvas }) => {
    const cards = await loadedMeasurements(canvas);
    await expect(sourcePicker(cards)).toHaveDisplayValue("Body composition");
    await expect(cardNames(cards)).toEqual(["Body fat", "Hips", "Weight"]);
    await expect(within(cards).getByRole("link", { name: /^Hips/ })).toHaveTextContent(
      /^HipsNot recorded yet/,
    );
  },
});

// A group holding more than fit shows its first six, in its order, and says so.
export const LargeTrackingGroup = meta.story({
  beforeEach: ({ msw }) => {
    const members = ["weight", "waist", "hips", "chest", "neck", "thigh", "calf", "body-fat"];
    const everything = trackingGroupOf("Everything", members);
    msw.use(
      ...api({
        recordings: [morningWeighIn, eveningBodyFat],
        trackingGroups: [everything],
        overviewSource: everything.id,
      }),
    );
  },
  play: async ({ canvas }) => {
    const cards = await loadedMeasurements(canvas);
    await expect(cardNames(cards)).toEqual(["Weight", "Waist", "Hips", "Chest", "Neck", "Thigh"]);
    await expect(
      within(cards).getByText("Showing the first 6 of 8 measurements in this group."),
    ).toBeVisible();
  },
});

/** Lets SavingAChoice's choice be kept. */
let keep = () => {};

// A choice shows as saving, and the cards stay as they were, until Wellkin keeps it.
export const SavingAChoice = meta.story({
  beforeEach: ({ msw }) => {
    const kept = new Promise<void>((resolve) => {
      keep = resolve;
    });
    msw.use(
      ...api({
        recordings: [morningWeighIn, eveningBodyFat],
        trackingGroups: [bodyComposition, heartHealth],
        setSourceKept: kept,
      }),
    );
  },
  play: async ({ canvas }) => {
    const cards = await loadedMeasurements(canvas);
    await userEvent.selectOptions(sourcePicker(cards), "Heart health");
    const status = within(cards).getByRole("status");
    await waitFor(() => expect(status).toHaveTextContent("Saving…"));
    await expect(cardNames(cards)).toEqual(["Weight", "Waist", "Body fat"]);

    keep();
    await waitFor(() => expect(cardNames(cards)).toEqual(["Waist"]));
    await expect(status).toHaveTextContent("");
  },
});

// Choosing fails: the cards go back to the earlier choice, and a toast offers Retry.
export const ChoosingFails = meta.story({
  beforeEach: ({ msw }) => {
    sourcesSet.length = 0;
    msw.use(
      ...api({
        recordings: [morningWeighIn, eveningBodyFat],
        trackingGroups: [bodyComposition, heartHealth],
        setSourceFails: true,
      }),
    );
    return () => toast.dismissAll();
  },
  play: async ({ canvas }) => {
    const cards = await loadedMeasurements(canvas);
    const picker = sourcePicker(cards);
    await userEvent.selectOptions(picker, "Heart health");
    const toasts = within(document.body).getByRole("region", { name: /Notifications/ });
    const retry = await within(toasts).findByRole("button", { name: "Retry" });
    await waitFor(() => expect(picker).toHaveDisplayValue("Recently recorded"));
    await expect(cardNames(cards)).toEqual(["Weight", "Waist", "Body fat"]);

    await userEvent.click(retry);
    await waitFor(() => expect(sourcesSet).toEqual([heartHealth.id, heartHealth.id]));
  },
});

// A chosen group's derived measurement that can't be calculated says so, with no value or trend.
export const ChosenGroupWithUnavailable = meta.story({
  beforeEach: ({ msw }) => {
    const bodySize = trackingGroupOf("Body size", ["bmi", "weight"]);
    msw.use(
      ...api({
        recordings: [morningWeighIn],
        trackingGroups: [bodySize],
        overviewSource: bodySize.id,
      }),
    );
  },
  play: async ({ canvas }) => {
    const cards = await loadedMeasurements(canvas);
    await expect(cardNames(cards)).toEqual(["BMI", "Weight"]);
    await expect(within(cards).getByRole("link", { name: /^BMI/ })).toHaveTextContent(
      /^BMIUnavailable/,
    );
  },
});

// A chosen group holding none of the user's measurements says so, rather than leave a blank.
export const ChosenGroupEmpty = meta.story({
  beforeEach: ({ msw }) => {
    const empty = trackingGroupOf("Someday", []);
    msw.use(
      ...api({
        recordings: [morningWeighIn],
        trackingGroups: [empty],
        overviewSource: empty.id,
      }),
    );
  },
  play: async ({ canvas }) => {
    const cards = await loadedMeasurements(canvas);
    await expect(within(cards).getByText("This group has no measurements yet.")).toBeVisible();
    await expect(within(cards).queryByRole("list")).toBeNull();
    await expect(sourcePicker(cards)).toHaveDisplayValue("Someday");
  },
});

// A chosen group since deleted leaves Recently recorded.
export const ChosenGroupDeleted = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(
      ...api({
        recordings: [morningWeighIn, eveningBodyFat],
        trackingGroups: [heartHealth],
        overviewSource: bodyComposition.id,
      }),
    );
  },
  play: async ({ canvas }) => {
    const cards = await loadedMeasurements(canvas);
    await expect(sourcePicker(cards)).toHaveDisplayValue("Recently recorded");
    await expect(cardNames(cards)).toEqual(["Weight", "Waist", "Body fat"]);
  },
});
