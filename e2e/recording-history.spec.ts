import { expect, test } from "@playwright/test";
import { expectNoAxeViolations } from "./axe.ts";

// Requirements §4 scenario 3, review part: a recording is reviewed later in recording history and
// corrected there, and the correction shows wherever the reading does. Other specs share Nova's
// data, so this one finds its recording by its note and removes it at the end.
test.describe("recording history", () => {
  test("a recording is reviewed, corrected and removed from recording history", async ({
    page,
  }) => {
    await page.goto("/biometrics/waist");
    const detail = page.getByRole("region", { name: "Waist" });
    const readings = detail.getByRole("region", { name: "Readings" });
    const quickLog = detail.getByRole("form", { name: "Quick log" });
    await quickLog.getByRole("textbox", { name: "Waist" }).fill("88");
    await quickLog.getByRole("textbox", { name: "Note (optional)" }).fill("Before review");
    await quickLog.getByRole("button", { name: "Log reading" }).click();
    await expect(quickLog.getByRole("button", { name: "Saved" })).toBeVisible();

    await page.getByRole("link", { name: "Recording history" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Recording history" })).toBeVisible();
    const recorded = page.getByRole("article").filter({ hasText: "Before review" });
    await expect(recorded).toContainText(/Waist\s*88\.0 cm/);
    await expectNoAxeViolations(page);

    await recorded.getByRole("button", { name: "Edit" }).click();
    const editor = page.getByRole("form", { name: "Edit recording" });
    await editor.getByRole("textbox", { name: "Waist" }).fill("87.5");
    await editor.getByRole("textbox", { name: "Note (optional)" }).fill("Reviewed");
    await expectNoAxeViolations(page);
    await editor.getByRole("button", { name: "Save" }).click();

    await expect(page.getByRole("region", { name: /Notifications/ })).toContainText(
      "Recording updated",
    );
    const reviewed = page.getByRole("article").filter({ hasText: "Reviewed" });
    await expect(reviewed).toContainText(/Waist\s*87\.5 cm/);
    await expect(page.getByRole("article").filter({ hasText: "Before review" })).toHaveCount(0);
    await page.reload();
    await expect(reviewed).toContainText(/Waist\s*87\.5 cm/);

    // The measure's own view shows the correction.
    await page.getByRole("link", { name: "Biometrics", exact: true }).first().click();
    await page
      .getByRole("navigation", { name: "Measures" })
      .getByRole("link", { name: /^Waist(?!-)/ })
      .click();
    await expect(readings.getByRole("listitem")).toHaveText([/^87\.5 cm\s*Reviewed$/]);

    // Removing its only reading removes the recording.
    await page.getByRole("link", { name: "Recording history" }).click();
    await reviewed.getByRole("button", { name: "Edit" }).click();
    await editor.getByRole("button", { name: "Remove Waist" }).click();
    const confirm = page.getByRole("alertdialog", { name: "Remove this reading?" });
    await expectNoAxeViolations(page);
    await confirm.getByRole("button", { name: "Remove" }).click();

    await expect(page.getByRole("region", { name: /Notifications/ })).toContainText(
      "Recording removed",
    );
    await expect(page.getByRole("article").filter({ hasText: "Reviewed" })).toHaveCount(0);
    await page.goto("/biometrics/waist");
    await expect(detail.getByText("No readings yet")).toBeVisible();
  });
});
