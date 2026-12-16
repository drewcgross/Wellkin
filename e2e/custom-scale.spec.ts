import { expect, test } from "@playwright/test";
import { expectNoAxeViolations } from "./axe.ts";
import { dated, readingRows, recordingSheet, scaleValue } from "./biometrics.ts";

// A user makes a bounded scale of their own, records it, sets a goal on it, then changes its
// bounds. Readings keep the scale they were rated on, the chart says earlier readings exist, and
// the goal becomes unavailable after a warning. Custom measurements cannot be deleted and specs share
// Nova's data, so no other spec uses this one.
test.describe("custom scale", () => {
  test("create a bounded scale, record it, set a goal and change its bounds", async ({ page }) => {
    await page.goto("/biometrics/measurements/new");
    const form = page.getByRole("form", { name: "New measurement" });
    await form.getByRole("textbox", { name: "Name" }).fill("Shoulder discomfort");
    await form
      .getByRole("textbox", { name: "Description (optional)" })
      .fill("Left shoulder, after lifting.");
    await form
      .getByRole("combobox", { name: "Measured as" })
      .selectOption("Scale (a whole-number rating)");
    const scale = form.getByRole("group", { name: "Scale" });
    await scale.getByRole("textbox", { name: "Highest value" }).fill("5");
    await scale.getByRole("textbox", { name: /Lowest means/ }).fill("None");
    await scale.getByRole("textbox", { name: /Highest means/ }).fill("Worst");
    await expectNoAxeViolations(page);
    await form.getByRole("button", { name: "Create measurement" }).click();

    const detail = page.getByRole("region", { name: "Shoulder discomfort" });
    await expect(detail.getByText("Left shoulder, after lifting.")).toBeVisible();
    await detail.getByRole("link", { name: "Record reading" }).click();
    const sheet = recordingSheet(page, "Shoulder discomfort");
    // Six steps, so it is rated from a row of its values, its ends' meanings under them.
    const row = sheet.getByRole("radiogroup", { name: "Shoulder discomfort" });
    await expect(row.getByRole("radio")).toHaveCount(6);
    await expect(row.getByRole("radio", { name: "0" })).toHaveAccessibleDescription("None");
    await expect(row.getByRole("radio", { name: "5" })).toHaveAccessibleDescription("Worst");
    await expectNoAxeViolations(page);
    await row.getByRole("radio", { name: "3" }).click();
    await row.getByRole("radio", { name: "3" }).press("ArrowRight");
    await expect(row.getByRole("radio", { name: "4" })).toBeChecked();
    await sheet.getByRole("button", { name: "Save" }).click();
    await expect(sheet).toBeHidden();
    const readings = detail.getByRole("region", { name: "Readings" });
    await expect(readingRows(readings)).toHaveText([dated(new RegExp(`${scaleValue(4, 5)}$`))]);
    await expect(readings.getByText("4 / 5")).toBeVisible();

    // A goal on the scale, in the scale's unit.
    await page.goto("/goals/new");
    await page.getByRole("radio", { name: "Shoulder discomfort" }).click();
    await page.getByRole("textbox", { name: "Target" }).fill("2");
    await page.getByRole("radio", { name: "At or below the target" }).click();
    await page.getByRole("button", { name: "Set goal" }).click();
    await expect(page.getByRole("link", { name: "Shoulder discomfort" })).toBeVisible();

    // New bounds: the user is warned of the goal before the change.
    await page.goto("/biometrics/measurements");
    await page
      .getByRole("navigation", { name: "Measurements" })
      .getByRole("link", { name: /^Shoulder discomfort/ })
      .click();
    await detail.getByRole("link", { name: "Edit measurement" }).click();
    const edit = page.getByRole("form", { name: "Edit measurement" });
    await edit.getByRole("textbox", { name: "Highest value" }).fill("10");
    await expect(edit.getByText(/A goal uses this measurement\./)).toBeVisible();
    await expectNoAxeViolations(page);
    await edit.getByRole("button", { name: "Save changes" }).click();
    const dialog = page.getByRole("alertdialog", { name: "Change the range?" });
    await dialog.getByRole("button", { name: "Change range" }).click();

    // The earlier reading keeps its own scale and is labelled with it; the chart says so.
    await expect(readingRows(readings)).toHaveText([
      dated(new RegExp(String.raw`${scaleValue(4, 5)}\s*Earlier scale, 0 to 5$`)),
    ]);
    await expect(
      detail
        .getByRole("region", { name: "Shoulder discomfort over time" })
        .getByText(/Readings from before this measurement's definition changed/),
    ).toBeVisible();
    await page.getByRole("link", { name: "Record reading" }).click();
    await sheet
      .getByRole("radiogroup", { name: "Shoulder discomfort" })
      .getByRole("radio", { name: "8" })
      .click();
    await sheet.getByRole("button", { name: "Save" }).click();
    await expect(sheet).toBeHidden();
    // Two readings today, so each shows its time.
    await expect(readingRows(readings)).toHaveText([
      new RegExp(String.raw`\d\s[AP]M${scaleValue(8, 10)}$`),
      new RegExp(String.raw`\d\s[AP]M${scaleValue(4, 5)}\s*Earlier scale, 0 to 5$`),
    ]);
    // Checked once the toast has faded in, so its contrast is measured at full opacity.
    await expect(
      page
        .getByRole("region", { name: /Notifications/ })
        .getByRole("listitem")
        .last(),
    ).toHaveCSS("opacity", "1");
    await expectNoAxeViolations(page);

    await page.goto("/goals");
    await page.getByRole("link", { name: "Shoulder discomfort" }).click();
    await expect(page.getByText(/Unavailable/).first()).toBeVisible();
  });
});
