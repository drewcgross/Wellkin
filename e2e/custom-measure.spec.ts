import { expect, test } from "@playwright/test";
import { expectNoAxeViolations } from "./axe.ts";

// Requirements §4 scenario 2, quantity part: a user makes a measure of their own, records it and
// reviews its history like any other. Custom measures cannot be deleted and specs share Nova's
// data, so no other spec makes or looks for one.
test.describe("custom measure", () => {
  test("create a custom measure, record it, review its history and rename it", async ({ page }) => {
    await page.goto("/biometrics");
    await page.getByRole("link", { name: "New measure" }).click();
    const form = page.getByRole("form", { name: "New measure" });
    await form.getByRole("textbox", { name: "Name" }).fill("Glasses of water");
    await form
      .getByRole("textbox", { name: "Description (optional)" })
      .fill("Full glasses drunk in the day.");
    await form
      .getByRole("combobox", { name: "Measured as" })
      .selectOption("Count (a number of things)");
    await expectNoAxeViolations(page);
    await form.getByRole("button", { name: "Create measure" }).click();

    const detail = page.getByRole("region", { name: "Glasses of water" });
    await expect(detail.getByText("Full glasses drunk in the day.")).toBeVisible();
    await expect(detail.getByText("No readings yet")).toBeVisible();
    const catalogue = page.getByRole("navigation", { name: "Measures" });
    await catalogue.getByRole("combobox", { name: "Standard or custom" }).selectOption("Custom");
    await expect(catalogue.getByRole("link", { name: /^Glasses of water/ })).toBeVisible();

    const quickLog = detail.getByRole("form", { name: "Quick log" });
    await quickLog.getByRole("textbox", { name: "Glasses of water" }).fill("6");
    await quickLog.getByRole("textbox", { name: "Note (optional)" }).fill("Hot day");
    await quickLog.getByRole("button", { name: "Log reading" }).click();
    await expect(quickLog.getByRole("button", { name: "Saved" })).toBeVisible();
    const readings = detail.getByRole("region", { name: "Readings" });
    await expect(readings.getByRole("listitem")).toHaveText([/^6\s*Hot day$/]);
    // Checked once the toast has faded in, so its contrast is measured at full opacity.
    await expect(
      page
        .getByRole("region", { name: /Notifications/ })
        .getByRole("listitem")
        .last(),
    ).toHaveCSS("opacity", "1");
    await expectNoAxeViolations(page);

    await page.getByRole("link", { name: "Recording history" }).click();
    const recorded = page.getByRole("article").filter({ hasText: "Hot day" });
    await expect(recorded).toContainText(/Glasses of water\s*6/);

    // Renamed, it keeps its readings and shows the new name wherever it appears.
    await page.goto("/biometrics");
    await catalogue.getByRole("link", { name: /^Glasses of water/ }).click();
    await detail.getByRole("link", { name: "Edit measure" }).click();
    const edit = page.getByRole("form", { name: "Edit measure" });
    await expect(edit.getByText(/This can't be changed\./)).toBeVisible();
    await edit.getByRole("textbox", { name: "Name" }).fill("Water (glasses)");
    await expectNoAxeViolations(page);
    await edit.getByRole("button", { name: "Save changes" }).click();

    const renamed = page.getByRole("region", { name: "Water (glasses)" });
    await expect(
      renamed.getByRole("region", { name: "Readings" }).getByRole("listitem"),
    ).toHaveText([/^6\s*Hot day$/]);
    await page.getByRole("link", { name: "Recording history" }).click();
    await expect(page.getByRole("article").filter({ hasText: "Hot day" })).toContainText(
      /Water \(glasses\)\s*6/,
    );
  });
});
