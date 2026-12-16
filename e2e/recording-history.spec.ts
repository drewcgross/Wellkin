import { expect, test } from "@playwright/test";
import { expectNoAxeViolations } from "./axe.ts";
import { dated, biometricsTab, readingRows, recordFromDetail } from "./biometrics.ts";

// A recording is reviewed later in recording history and corrected there, and the correction shows
// wherever the reading does. Other specs share Nova's data, so this one finds its recording by its
// note and removes it at the end.
test.describe("recording history", () => {
  test("a recording is reviewed, corrected and removed from recording history", async ({
    page,
  }) => {
    await page.goto("/biometrics/measurements/waist");
    const detail = page.getByRole("region", { name: "Waist" });
    const readings = detail.getByRole("region", { name: "Readings" });
    await recordFromDetail(page, "Waist", "88", { note: "Before review" });

    await biometricsTab(page, "History").click();
    await expect(page.getByRole("heading", { level: 2, name: "History" })).toBeVisible();
    const recorded = page.getByRole("article").filter({ hasText: "Before review" });
    await expect(recorded).toContainText(/Waist.*88\.0 cm/);
    // It is listed under the day it was taken: today, so no year.
    await expect(
      page.getByRole("region", { name: /^[A-Z][a-z]{2} \d{1,2}$/ }).filter({ has: recorded }),
    ).toHaveCount(1);
    await expectNoAxeViolations(page);

    await recorded.getByRole("button", { name: "Correct" }).click();
    const editor = page.getByRole("form", { name: "Correct recording" });
    await editor.getByRole("textbox", { name: "Waist" }).fill("87.5");
    await editor.getByRole("textbox", { name: "Note (optional)" }).fill("Reviewed");
    await expectNoAxeViolations(page);
    await editor.getByRole("button", { name: "Save" }).click();

    await expect(page.getByRole("region", { name: /Notifications/ })).toContainText(
      "Recording corrected",
    );
    const reviewed = page.getByRole("article").filter({ hasText: "Reviewed" });
    await expect(reviewed).toContainText(/Waist.*87\.5 cm/);
    await expect(page.getByRole("article").filter({ hasText: "Before review" })).toHaveCount(0);
    await page.reload();
    await expect(reviewed).toContainText(/Waist.*87\.5 cm/);

    // The measurement's own view shows the correction.
    await biometricsTab(page, "Measurements").click();
    await page
      .getByRole("navigation", { name: "Measurements" })
      .getByRole("link", { name: /^Waist(?!-)/ })
      .click();
    await expect(readingRows(readings)).toHaveText([dated(/\s*Reviewed87\.5 cm$/)]);

    // Removing its only reading removes the recording.
    await biometricsTab(page, "History").click();
    await reviewed.getByRole("button", { name: "Correct" }).click();
    // Every reading's Remove reads the same; the measurement it removes describes it.
    await editor
      .getByRole("listitem")
      .filter({ has: page.getByRole("textbox", { name: "Waist" }) })
      .getByRole("button", { name: "Remove reading" })
      .click();
    const confirm = page.getByRole("alertdialog", { name: "Remove this reading?" });
    await expectNoAxeViolations(page);
    await confirm.getByRole("button", { name: "Remove" }).click();

    await expect(page.getByRole("region", { name: /Notifications/ })).toContainText(
      "Recording removed",
    );
    await expect(page.getByRole("article").filter({ hasText: "Reviewed" })).toHaveCount(0);
    await page.goto("/biometrics/measurements/waist");
    await expect(detail.getByText("No readings yet")).toBeVisible();
  });
});
