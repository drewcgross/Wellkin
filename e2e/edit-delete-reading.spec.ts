import { expect, test } from "@playwright/test";
import { expectNoAxeViolations } from "./axe.ts";
import { recordFromDetail } from "./biometrics.ts";

test.describe("edit and delete a reading", () => {
  test("a reading edited in place keeps the change; a deleted one is gone", async ({ page }) => {
    await page.goto("/biometrics/measures/waist");
    const detail = page.getByRole("region", { name: "Waist" });
    const readings = detail.getByRole("region", { name: "Readings" });
    await expect(detail.getByText("No readings yet")).toBeVisible();

    await recordFromDetail(page, "Waist", "90");
    await expect(readings.getByRole("listitem")).toHaveText(["90.0 cm"]);

    await readings.getByRole("button", { name: /^90\.0 cm/ }).click();
    const editor = readings.getByRole("form", { name: "Edit reading" });
    await editor.getByRole("textbox", { name: "Waist" }).fill("89.5");
    await editor.getByRole("textbox", { name: "Note (optional)" }).fill("After the run");
    await expectNoAxeViolations(page);
    await editor.getByRole("button", { name: "Save" }).click();

    await expect(page.getByRole("region", { name: /Notifications/ })).toContainText(
      "Reading updated",
    );
    await expect(readings.getByRole("listitem")).toHaveText([/^89\.5 cm\s*After the run$/]);
    // The latest value in the headline follows the edit.
    await expect(detail.getByRole("paragraph").filter({ hasText: /^89\.5 cm$/ })).toBeVisible();
    await page.reload();
    await expect(readings.getByRole("listitem")).toHaveText([/^89\.5 cm\s*After the run$/]);

    await readings.getByRole("button", { name: /^89\.5 cm/ }).click();
    await editor.getByRole("button", { name: "Delete" }).click();
    const confirm = page.getByRole("alertdialog", { name: "Delete this reading?" });
    await expectNoAxeViolations(page);
    await confirm.getByRole("button", { name: "Delete" }).click();

    await expect(readings.getByText("Readings you record appear here.")).toBeVisible();
    await expect(detail.getByText("No readings yet")).toBeVisible();
    await page.reload();
    await expect(readings.getByText("Readings you record appear here.")).toBeVisible();
  });
});
