import { expect, test } from "./fixtures.ts";
import { expectNoAxeViolations } from "./axe.ts";
import { dated, latestValue, readingAction, readingRows, recordFromDetail } from "./biometrics.ts";

test.describe("correct and remove a reading", () => {
  test("a reading corrected in place keeps the change; a removed one is gone", async ({ page }) => {
    await page.goto("/biometrics/measurements/waist");
    const detail = page.getByRole("region", { name: "Waist" });
    const readings = detail.getByRole("region", { name: "Readings" });
    // The chart loads apart from the readings, above them: until it has, a menu opened on a reading
    // moves down with its button as the chart arrives, and can end up below the screen.
    const chart = detail.getByRole("region", { name: "Waist over time" });
    await expect(detail.getByText("No readings yet")).toBeVisible();

    await recordFromDetail(page, "Waist", "90");
    await expect(readingRows(readings)).toHaveText([dated(/90\.0 cm$/)]);
    await expect(chart.getByRole("definition").first()).toHaveText(/^90\.0 cm on /);

    await readingAction(readings, "90.0 cm", "Correct");
    const editor = readings.getByRole("form", { name: "Correct reading" });
    await editor.getByRole("textbox", { name: "Waist" }).fill("89.5");
    await editor.getByRole("textbox", { name: "Note (optional)" }).fill("After the run");
    await expectNoAxeViolations(page);
    await editor.getByRole("button", { name: "Save" }).click();

    await expect(page.getByRole("region", { name: /Notifications/ })).toContainText(
      "Reading corrected",
    );
    await expect(readingRows(readings)).toHaveText([dated(/\s*After the run89\.5 cm$/)]);
    // The latest value in the headline follows the correction.
    await expect(latestValue(detail)).toHaveText("89.5 cm");
    await page.reload();
    await expect(readingRows(readings)).toHaveText([dated(/\s*After the run89\.5 cm$/)]);
    await expect(chart.getByRole("definition").first()).toHaveText(/^89\.5 cm on /);

    await readings.getByRole("button", { name: /^Actions for 89\.5 cm on / }).click();
    await expect(page.getByRole("menu")).toBeVisible();
    await expectNoAxeViolations(page);
    await page.getByRole("menuitem", { name: "Remove" }).click();
    const confirm = page.getByRole("alertdialog", { name: "Remove this reading?" });
    await expectNoAxeViolations(page);
    await confirm.getByRole("button", { name: "Remove" }).click();

    await expect(readings.getByText("Readings you record appear here.")).toBeVisible();
    await expect(detail.getByText("No readings yet")).toBeVisible();
    await page.reload();
    await expect(readings.getByText("Readings you record appear here.")).toBeVisible();
  });
});
