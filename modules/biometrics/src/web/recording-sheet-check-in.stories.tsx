import { toast } from "@wellkin/core/web";
import { expect, screen, userEvent, waitFor, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import {
  addMeasurement,
  api,
  Routed,
  sent,
  sheetNamed,
  toastRegion,
  weekly,
} from "./recording-sheet.fixtures.tsx";

const meta = preview.meta({
  title: "Biometrics/Recording sheet/Check-in",
  component: Routed,
  args: { path: `/biometrics/check-ins?checkIn=${weekly?.id}` },
  beforeEach: () => () => toast.dismissAll(),
});

// Starting a check-in opens the sheet titled with it, inviting whichever measurements the user
// has, and holding its measurements in order, each blank. A partly filled one records only the
// values entered, counted beside Cancel.
export const Prefilled = meta.story({
  args: { path: `/biometrics/check-ins?checkIn=${weekly?.id}` },
  beforeEach: ({ msw }) => {
    msw.use(...api());
  },
  play: async ({ canvas }) => {
    const sheet = await sheetNamed("Weekly check-in");
    await expect(sheet).toHaveAccessibleDescription(
      "Record whichever measurements you have today.",
    );
    await expect(
      within(sheet).getByText("Record whichever measurements you have today."),
    ).toBeVisible();
    const inputs = within(sheet).getAllByRole("textbox");
    await expect(inputs).toEqual(
      ["Weight", "Body fat", "Waist", "Hips"].map((name) =>
        within(sheet).getByRole("textbox", { name }),
      ),
    );
    for (const input of inputs) await expect(input).toHaveValue("");
    await waitFor(() =>
      expect(within(sheet).getByRole("textbox", { name: "Weight" })).toHaveAccessibleDescription(
        "Last: 81.6 kg · Feb 27",
      ),
    );

    await userEvent.type(within(sheet).getByRole("textbox", { name: "Weight" }), "81.2");
    await userEvent.type(within(sheet).getByRole("textbox", { name: "Waist" }), "84");
    await expect(within(sheet).getByText("2 readings entered")).toBeVisible();
    await userEvent.click(within(sheet).getByRole("button", { name: "Save" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await expect(canvas.getByText("Showing /biometrics/check-ins")).toBeVisible();
    await within(toastRegion()).findByText("2 readings saved");
    await expect(sent.recordReadings).toMatchObject([
      {
        readings: [
          { measurement: "weight", value: { value: 81.2, unit: "kg" } },
          { measurement: "waist", value: { value: 84, unit: "cm" } },
        ],
      },
    ]);
  },
});

// For this recording only, a check-in's measurement can be removed and another added; the check-in
// itself is not changed.
export const AddAndRemove = meta.story({
  args: { path: `/biometrics?checkIn=${weekly?.id}` },
  beforeEach: ({ msw }) => {
    msw.use(...api());
  },
  play: async () => {
    const sheet = await sheetNamed("Weekly check-in");
    await userEvent.click(within(sheet).getByRole("button", { name: "Remove Hips" }));
    await expect(within(sheet).queryByRole("textbox", { name: "Hips" })).toBeNull();
    await addMeasurement(sheet, "Resting heart rate");
    const heartRate = within(sheet).getByRole("textbox", { name: "Resting heart rate" });
    await expect(heartRate).toHaveFocus();

    await userEvent.type(heartRate, "58");
    await userEvent.click(within(sheet).getByRole("button", { name: "Save" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await within(toastRegion()).findByText("1 reading saved");
    await expect(sent.recordReadings).toMatchObject([
      { readings: [{ measurement: "resting-heart-rate", value: { value: 58 } }] },
    ]);
  },
});

// A check-in that no longer exists opens the empty sheet.
export const Missing = meta.story({
  args: { path: "/biometrics?checkIn=019ca8bb-b5c0-7000-8000-ffffffffffff" },
  beforeEach: ({ msw }) => {
    msw.use(...api());
  },
  play: async () => {
    const sheet = await sheetNamed("New recording");
    await expect(within(sheet).queryAllByRole("textbox")).toEqual([]);
  },
});
