import { expect, test } from "@playwright/test";
import { recordFromDetail } from "./biometrics.ts";

// A backdated entry, a corrected value and a removed duplicate leave the latest value accurate.
// (Each change's history is covered by the capabilities' tests.)
test.describe("backdated entry and correction", () => {
  test("an earlier reading, a corrected value and a removed duplicate keep the latest accurate", async ({
    page,
  }) => {
    await page.goto("/biometrics/measures/body-fat");
    const detail = page.getByRole("region", { name: "Body fat" });
    const readings = detail.getByRole("region", { name: "Readings" });
    const headline = (value: string) =>
      detail.getByRole("paragraph").filter({ hasText: new RegExp(`^${value}$`) });
    await expect(detail.getByText("No readings yet")).toBeVisible();

    // Today's reading, then the same one again by mistake.
    await recordFromDetail(page, "Body fat", "22");
    await recordFromDetail(page, "Body fat", "22");
    // An earlier observation, entered afterwards: the latest is still today's.
    await recordFromDetail(page, "Body fat", "25", { date: "2026-01-15" });
    await expect(readings.getByRole("listitem")).toHaveText([/^22\.0%/, /^22\.0%/, /^25\.0%/]);
    await expect(headline("22.0%")).toBeVisible();

    // The earlier value was wrong.
    await readings.getByRole("button", { name: /^25\.0%/ }).click();
    const editor = readings.getByRole("form", { name: "Edit reading" });
    await editor.getByRole("textbox", { name: "Body fat" }).fill("24");
    await editor.getByRole("button", { name: "Save" }).click();
    await expect(readings.getByRole("listitem")).toHaveText([/^22\.0%/, /^22\.0%/, /^24\.0%/]);

    // Remove the duplicate.
    await readings
      .getByRole("button", { name: /^22\.0%/ })
      .first()
      .click();
    await editor.getByRole("button", { name: "Delete" }).click();
    await page
      .getByRole("alertdialog", { name: "Delete this reading?" })
      .getByRole("button", { name: "Delete" })
      .click();
    await expect(readings.getByRole("listitem")).toHaveText([/^22\.0%/, /^24\.0%/]);
    await expect(headline("22.0%")).toBeVisible();

    await page.reload();
    await expect(readings.getByRole("listitem")).toHaveText([/^22\.0%/, /^24\.0%/]);
    await expect(headline("22.0%")).toBeVisible();
    await expect(
      page.getByRole("navigation", { name: "Measures" }).getByRole("link", { name: /^Body fat/ }),
    ).toContainText("22.0%");
  });
});
