import { toast } from "@wellkin/core/web";
import { expect, fireEvent, screen, userEvent, waitFor, within } from "storybook/test";
import preview from "../../../../.storybook/preview.tsx";
import {
  addMeasurement,
  api,
  failure,
  Routed,
  sent,
  sheetNamed,
  toastRegion,
  UUID_V7,
  weekly,
} from "./recording-sheet.fixtures.tsx";

const meta = preview.meta({
  title: "Biometrics/Recording sheet",
  component: Routed,
  args: { path: "/biometrics/recordings?record=" },
  beforeEach: () => () => toast.dismissAll(),
});

// Record, on any tab, opens the empty sheet over that tab's page.
export const OpenedByRecord = meta.story({
  args: { path: "/biometrics/recordings" },
  beforeEach: ({ msw }) => {
    msw.use(...api());
  },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("link", { name: "Record" }));
    const sheet = await sheetNamed("New recording");
    await expect(canvas.getByText("Showing /biometrics/recordings?record=")).toBeInTheDocument();
    await expect(
      within(sheet).getByRole("group", { name: "Measurements" }),
    ).toHaveAccessibleDescription("Add the measurements you want to record.");
    await expect(within(sheet).queryAllByRole("textbox")).toEqual([]);

    await userEvent.click(within(sheet).getByRole("button", { name: "Close" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await expect(canvas.getByText("Showing /biometrics/recordings")).toBeVisible();
    await expect(canvas.getByRole("link", { name: "Record" })).toHaveFocus();
  },
});

// Empty: any measurement can be added and removed. Each input shows the latest reading as context
// but starts blank; a line beside Cancel counts the values filled in, and blank ones aren't sent.
// Saved, the sheet closes on the same page and the toast gives the count.
export const Empty = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...api());
  },
  play: async ({ canvas }) => {
    const sheet = await sheetNamed("New recording");
    await userEvent.click(within(sheet).getByRole("button", { name: "Save" }));
    await expect(
      within(sheet).getByRole("group", { name: "Measurements" }),
    ).toHaveAccessibleDescription(/Enter at least one value\./);
    await expect(sent.recordReadings).toEqual([]);

    await addMeasurement(sheet, "Weight");
    const weight = within(sheet).getByRole("textbox", { name: "Weight" });
    await expect(weight).toHaveFocus();
    await expect(weight).toHaveValue("");
    // The latest reading arrives after the input, which never waits for it.
    await waitFor(() => expect(weight).toHaveAccessibleDescription("Last: 81.6 kg · Feb 27"));
    await addMeasurement(sheet, "Body fat");
    await addMeasurement(sheet, "Waist");
    await waitFor(() =>
      expect(within(sheet).getByRole("textbox", { name: "Waist" })).toHaveAccessibleDescription(
        "No readings yet",
      ),
    );
    const picker = within(sheet).getByRole("combobox", { name: "Add a measurement" });
    await expect(within(picker).queryByRole("option", { name: "Waist" })).toBeNull();
    await userEvent.click(within(sheet).getByRole("button", { name: "Remove Body fat" }));
    await expect(within(sheet).queryByRole("textbox", { name: "Body fat" })).toBeNull();
    await addMeasurement(sheet, "Body fat");

    await userEvent.type(weight, "81.2");
    await expect(within(sheet).getByText("1 reading entered")).toBeVisible();
    await userEvent.type(within(sheet).getByRole("textbox", { name: "Body fat" }), "22.5");
    await expect(within(sheet).getByText("Blank measurements won't be recorded.")).toBeVisible();
    await userEvent.click(within(sheet).getByRole("button", { name: "Save" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await expect(canvas.getByText("Showing /biometrics/recordings")).toBeVisible();
    await within(toastRegion()).findByText("2 readings saved");
    await expect(sent.recordReadings).toEqual([
      {
        id: expect.stringMatching(UUID_V7),
        takenAt: expect.any(String),
        note: null,
        readings: [
          {
            id: expect.stringMatching(UUID_V7),
            measurement: "weight",
            value: { value: 81.2, unit: "kg" },
          },
          {
            id: expect.stringMatching(UUID_V7),
            measurement: "body-fat",
            value: { value: 22.5, unit: "percent" },
          },
        ],
      },
    ]);
  },
});

// Recording one measurement opens the sheet named for it, with just that measurement: its latest
// reading as context, its value blank, and no count of readings entered or note on blank ones.
// The note is one per recording, behind "Add a note".
export const SingleMeasurement = meta.story({
  args: { path: "/biometrics/measurements/weight?record=weight" },
  beforeEach: ({ msw }) => {
    msw.use(...api());
  },
  play: async ({ canvas }) => {
    const sheet = await sheetNamed("Weight");
    const weight = await within(sheet).findByRole("textbox", { name: "Weight" });
    await expect(weight).toHaveValue("");
    await waitFor(() => expect(weight).toHaveAccessibleDescription("Last: 81.6 kg · Feb 27"));
    await expect(within(sheet).queryByRole("combobox", { name: "Add a measurement" })).toBeNull();
    await expect(within(sheet).queryByRole("button", { name: "Remove Weight" })).toBeNull();
    await expect(within(sheet).queryByText("No readings entered")).toBeNull();
    await expect(within(sheet).queryByText("Blank measurements won't be recorded.")).toBeNull();
    await expect(sheet).not.toHaveAccessibleDescription(/./);

    await expect(within(sheet).queryByRole("textbox", { name: "Note (optional)" })).toBeNull();
    await userEvent.click(within(sheet).getByRole("button", { name: "Add a note" }));
    const note = within(sheet).getByRole("textbox", { name: "Note (optional)" });
    await expect(note).toHaveFocus();
    await userEvent.type(note, "Fasted");
    await expect(within(sheet).queryByRole("button", { name: "Add a note" })).toBeNull();

    await userEvent.type(weight, "81.2");
    await userEvent.click(within(sheet).getByRole("button", { name: "Save" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await expect(canvas.getByText("Showing /biometrics/measurements/weight")).toBeVisible();
    await within(toastRegion()).findByText("1 reading saved");
    await expect(sent.recordReadings).toMatchObject([
      { note: "Fasted", readings: [{ measurement: "weight", value: { value: 81.2, unit: "kg" } }] },
    ]);
  },
});

// Recorded now unless changed: Change reveals a required date and an optional time, read on the
// user's clock (UTC+5:45 here); a date alone is 12:00.
export const When = meta.story({
  args: { path: "/biometrics/measurements/weight?record=weight" },
  beforeEach: ({ msw }) => {
    msw.use(...api());
  },
  play: async () => {
    const sheet = await sheetNamed("Weight");
    const collected = within(sheet).getByRole("group", { name: "When" });
    await expect(collected).toHaveTextContent(/Now/);
    await expect(within(sheet).queryByLabelText("Date")).toBeNull();
    const change = within(collected).getByRole("button", { name: "Change" });
    await expect(change).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(change);

    const date = within(collected).getByLabelText("Date");
    await expect(date).toHaveFocus();
    await expect(date).toBeRequired();
    await expect(within(collected).getByLabelText("Time (optional)")).toHaveValue("");
    await fireEvent.change(date, { target: { value: "" } });
    await userEvent.type(within(sheet).getByRole("textbox", { name: "Weight" }), "81.2");
    await userEvent.click(within(sheet).getByRole("button", { name: "Save" }));
    await expect(date).toHaveAccessibleDescription("Enter a date.");
    await expect(sent.recordReadings).toEqual([]);

    await fireEvent.change(date, { target: { value: "2026-02-14" } });
    await userEvent.click(within(sheet).getByRole("button", { name: "Save" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await expect(sent.recordReadings).toMatchObject([{ takenAt: "2026-02-14T06:15:00.000Z" }]);
  },
});

export const CollectionDateAndTime = meta.story({
  args: { path: "/biometrics/measurements/weight?record=weight" },
  beforeEach: ({ msw }) => {
    msw.use(...api());
  },
  play: async () => {
    const sheet = await sheetNamed("Weight");
    await userEvent.type(within(sheet).getByRole("textbox", { name: "Weight" }), "81.2");
    await userEvent.click(within(sheet).getByRole("button", { name: "Change" }));
    await fireEvent.change(within(sheet).getByLabelText("Date"), {
      target: { value: "2026-02-14" },
    });
    await fireEvent.change(within(sheet).getByLabelText("Time (optional)"), {
      target: { value: "07:30" },
    });
    // Back to now, then changed again: the date and time typed are kept.
    await userEvent.click(within(sheet).getByRole("button", { name: "Use now" }));
    await expect(within(sheet).queryByLabelText("Date")).toBeNull();
    await userEvent.click(within(sheet).getByRole("button", { name: "Change" }));
    await expect(within(sheet).getByLabelText("Time (optional)")).toHaveValue("07:30");
    await userEvent.click(within(sheet).getByRole("button", { name: "Save" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await expect(sent.recordReadings).toMatchObject([{ takenAt: "2026-02-14T01:45:00.000Z" }]);
  },
});

// A value outside its limits is caught inline and nothing is sent; a rule the server reports is
// shown on the field it concerns, never as a toast.
export const FieldErrors = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(
      ...api(() =>
        failure("rule_violation", 422, {
          violations: [
            { field: "readings.1.value", rule: "outside_limits" },
            { field: "takenAt", rule: "in_future" },
          ],
        }),
      ),
    );
  },
  play: async () => {
    const sheet = await sheetNamed("New recording");
    await addMeasurement(sheet, "Weight");
    await addMeasurement(sheet, "Waist");
    const weight = within(sheet).getByRole("textbox", { name: "Weight" });
    const waist = within(sheet).getByRole("textbox", { name: "Waist" });
    await userEvent.type(weight, "1000");
    await userEvent.type(waist, "80");
    await userEvent.click(within(sheet).getByRole("button", { name: "Save" }));
    await expect(weight).toHaveAccessibleDescription(/Enter a value from 20.0 kg to 400.0 kg\.$/);
    await expect(sent.recordReadings).toEqual([]);

    await userEvent.clear(weight);
    await userEvent.type(weight, "81.6");
    await userEvent.click(within(sheet).getByRole("button", { name: "Change" }));
    await userEvent.click(within(sheet).getByRole("button", { name: "Save" }));

    await waitFor(() =>
      expect(waist).toHaveAccessibleDescription(/Enter a value from 40.0 cm to 250.0 cm\.$/),
    );
    await expect(weight).not.toHaveAttribute("aria-invalid");
    await expect(within(sheet).getByLabelText("Date")).toHaveAccessibleDescription(
      "This time is in the future.",
    );
    await expect(within(toastRegion()).queryByRole("listitem")).toBeNull();
    await expect(screen.getByRole("dialog")).toBeVisible();
  },
});

// A failed save keeps the sheet open with what was typed and raises a sticky toast; Retry resends
// the same recording, ids included, so the server stores it once.
export const ErrorThenRetry = meta.story({
  name: "Error + retry",
  args: { path: "/biometrics/measurements/weight?record=weight" },
  beforeEach: ({ msw }) => {
    msw.use(...api((attempt) => (attempt === 1 ? failure("internal", 500) : undefined)));
  },
  play: async ({ canvas }) => {
    const sheet = await sheetNamed("Weight");
    await userEvent.type(within(sheet).getByRole("textbox", { name: "Weight" }), "81.2");
    await userEvent.click(within(sheet).getByRole("button", { name: "Save" }));

    const region = toastRegion();
    await within(region).findByText("Something went wrong. Nothing was saved.");
    await expect(within(sheet).getByRole("textbox", { name: "Weight" })).toHaveValue("81.2");

    await userEvent.click(within(region).getByRole("button", { name: "Retry" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await expect(canvas.getByText("Showing /biometrics/measurements/weight")).toBeVisible();
    const [first, retried] = sent.recordReadings;
    await expect(sent.recordReadings).toHaveLength(2);
    await expect(retried).toEqual(first);
  },
});

// The actions close the sheet: Cancel beside a count of the values filled in, Save under them.
// Cancel leaves the page as it was and gives focus back to what opened the sheet.
export const Actions = meta.story({
  args: { path: "/biometrics/recordings" },
  beforeEach: ({ msw }) => {
    msw.use(...api());
  },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("link", { name: "Record" }));
    const sheet = await sheetNamed("New recording");
    await expect(within(sheet).getByText("No readings entered")).toBeVisible();
    await addMeasurement(sheet, "Weight");
    await userEvent.type(within(sheet).getByRole("textbox", { name: "Weight" }), "81.2");
    await expect(within(sheet).getByText("1 reading entered")).toBeVisible();

    await userEvent.click(within(sheet).getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await expect(canvas.getByText("Showing /biometrics/recordings")).toBeVisible();
    await expect(canvas.getByRole("link", { name: "Record" })).toHaveFocus();
    await expect(sent.recordReadings).toEqual([]);
  },
});

// On a phone the sheet fills the screen.
export const Phone = meta.story({
  args: { path: "/biometrics/measurements/weight?record=weight" },
  globals: { viewport: { value: "mobile1" } },
  beforeEach: ({ msw }) => {
    msw.use(...api());
  },
  play: async () => {
    const sheet = await sheetNamed("Weight");
    await waitFor(() => expect(sheet.getBoundingClientRect().top).toBe(0));
    await expect(sheet.getBoundingClientRect().width).toBe(window.innerWidth);
    await expect(sheet.getBoundingClientRect().height).toBe(window.innerHeight);
    await expect(within(sheet).getByRole("button", { name: "Save" })).toBeVisible();
  },
});

// However many measurements a check-in holds, Save stays on screen: the actions are pinned to the
// sheet's foot while its measurements scroll.
export const PhoneActionsReachable = meta.story({
  args: { path: `/biometrics?checkIn=${weekly?.id}` },
  globals: { viewport: { value: "mobile1" } },
  beforeEach: ({ msw }) => {
    msw.use(...api());
  },
  play: async () => {
    const sheet = await sheetNamed("Weekly check-in");
    await waitFor(() => expect(sheet.getBoundingClientRect().top).toBe(0));
    const save = within(sheet).getByRole("button", { name: "Save" });
    await expect(save.getBoundingClientRect().bottom).toBeLessThanOrEqual(window.innerHeight);
    const cancel = within(sheet).getByRole("button", { name: "Cancel" });
    await expect(cancel.getBoundingClientRect().bottom).toBeLessThanOrEqual(window.innerHeight);
  },
});
