import { expect, test } from "@playwright/test";
import { expectNoAxeViolations } from "./axe.ts";
import { biometricsTab, readingRows, recordingSheet } from "./biometrics.ts";

// Several measurements recorded together as one recording, with one note; a blank value is not
// recorded. (Other specs share Nova's measurements, so this one asserts only on the values it records.)
test.describe("record several measurements", () => {
  test("filled-in values are recorded together and each becomes its measurement's latest", async ({
    page,
  }) => {
    await page.goto("/biometrics/recordings");
    await page.getByRole("link", { name: "Record", exact: true }).click();
    const form = recordingSheet(page, "New recording");
    await expect(form.getByText("Add the measurements you want to record.")).toBeVisible();
    await expectNoAxeViolations(page);

    for (const name of ["Weight", "Body fat", "Waist"]) {
      await form.getByRole("combobox", { name: "Add a measurement" }).selectOption(name);
      await form.getByRole("button", { name: "Add", exact: true }).click();
    }
    await form.getByRole("textbox", { name: "Weight" }).fill("77.7");
    await form.getByRole("textbox", { name: "Body fat" }).fill("19.5");
    await form.getByRole("button", { name: "Add a note" }).click();
    await form.getByRole("textbox", { name: "Note (optional)" }).fill("After the run");
    await expect(form.getByText("2 readings entered")).toBeVisible();
    await expect(form.getByText("Blank measurements won't be recorded.")).toBeVisible();
    await expectNoAxeViolations(page);
    await form.getByRole("button", { name: "Save" }).click();

    // Saved, the sheet closes on the page it was opened from.
    await expect(form).toBeHidden();
    await expect(page.getByRole("heading", { level: 2, name: "History" })).toBeVisible();
    await expect(
      page.getByRole("region", { name: /Notifications/ }).getByText("2 readings saved"),
    ).toBeVisible();
    await biometricsTab(page, "Measurements").click();
    await page
      .getByRole("navigation", { name: "Measurements" })
      .getByRole("link", { name: /^Weight/ })
      .click();
    const weight = page.getByRole("region", { name: "Weight" });
    const readings = weight.getByRole("region", { name: "Readings" });
    await expect(readingRows(readings).first()).toContainText("77.7 kg");
    await expect(readingRows(readings).first()).toContainText("After the run");

    // The other value shares the recording's note.
    const measurements = page.getByRole("navigation", { name: "Measurements" });
    await expect(measurements.getByRole("link", { name: /^Body fat/ })).toContainText("19.5%");
    await measurements.getByRole("link", { name: /^Body fat/ }).click();
    const bodyFat = page.getByRole("region", { name: "Body fat" });
    const first = readingRows(bodyFat.getByRole("region", { name: "Readings" })).first();
    await expect(first).toContainText("19.5%");
    await expect(first).toContainText("After the run");
  });

  test("on a phone the actions stay in reach, and Cancel records nothing", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/biometrics/recordings");
    await page.getByRole("link", { name: "Record", exact: true }).click();
    const form = recordingSheet(page, "New recording");
    for (const name of ["Weight", "Body fat", "Waist", "Hips"]) {
      await form.getByRole("combobox", { name: "Add a measurement" }).selectOption(name);
      await form.getByRole("button", { name: "Add", exact: true }).click();
    }
    await form.getByRole("textbox", { name: "Weight" }).fill("70.1");
    await expect(form.getByRole("button", { name: "Save" })).toBeInViewport();
    await expect(form.getByRole("button", { name: "Cancel" })).toBeInViewport();
    await expectNoAxeViolations(page);

    await form.getByRole("button", { name: "Cancel" }).click();
    await expect(form).toBeHidden();
    await expect(page.getByRole("link", { name: "Record", exact: true })).toBeFocused();
    await expect(page.getByRole("region", { name: /Notifications/ })).not.toContainText("saved");
  });
});
