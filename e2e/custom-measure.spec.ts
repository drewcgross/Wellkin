import { randomUUID } from "node:crypto";
import { expect, type Locator, test } from "@playwright/test";
import { expectNoAxeViolations } from "./axe.ts";
import { biometricsTab, catalogueOfAll, openFilters } from "./biometrics.ts";

// A user makes a measure of their own, records it and reviews its history like any other, and adds
// it to a check-in and a tracking group. Custom measures cannot be deleted and specs share Nova's
// data, so no other spec makes or looks for one.
test.describe("custom measure", () => {
  test("create a custom measure, record it, rename it, then check in and group with it", async ({
    page,
  }) => {
    await page.goto("/biometrics");
    await biometricsTab(page, "Measures").click();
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
    const catalogue = await catalogueOfAll(page);
    await openFilters(catalogue);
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

    await biometricsTab(page, "Recordings").click();
    const recorded = page.getByRole("article").filter({ hasText: "Hot day" });
    await expect(recorded).toContainText(/Glasses of water\s*6/);

    // Renamed, it keeps its readings and shows the new name wherever it appears.
    await biometricsTab(page, "Measures").click();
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
    await biometricsTab(page, "Recordings").click();
    await expect(page.getByRole("article").filter({ hasText: "Hot day" })).toContainText(
      /Water \(glasses\)\s*6/,
    );

    // It joins a check-in and a tracking group like any standard measure. Both are named for this
    // run; the check-in is deleted again, as the check-in spec expects only the provided ones.
    const own = `Water ${randomUUID().slice(0, 8)}`;
    const addWater = async (editor: Locator) => {
      await editor.getByRole("textbox", { name: "Name" }).fill(own);
      await editor.getByRole("combobox", { name: "Add a measure" }).selectOption("Water (glasses)");
      await editor.getByRole("button", { name: "Add", exact: true }).click();
    };
    await page.goto("/biometrics/check-ins/new");
    const newCheckIn = page.getByRole("form", { name: "New check-in" });
    await addWater(newCheckIn);
    await newCheckIn.getByRole("button", { name: "Save check-in" }).click();
    await expect(
      page.getByRole("list", { name: `Measures in ${own}` }).getByRole("listitem"),
    ).toHaveText(["Water (glasses)"]);
    await page.getByRole("link", { name: `Start ${own}` }).click();
    const checkIn = page.getByRole("form", { name: own });
    await checkIn.getByRole("textbox", { name: "Water (glasses)" }).fill("3");
    await checkIn.getByRole("textbox", { name: "Note (optional)" }).fill("Checked in water");
    await checkIn.getByRole("button", { name: "Save recording" }).click();
    await expect(page.getByRole("region", { name: "Water (glasses)" })).toBeVisible();
    await biometricsTab(page, "Recordings").click();
    await expect(page.getByRole("article").filter({ hasText: "Checked in water" })).toContainText(
      /Water \(glasses\)\s*3/,
    );
    await page.goto("/biometrics/check-ins");
    await page.getByRole("button", { name: `Delete ${own}` }).click();
    await page
      .getByRole("alertdialog", { name: `Delete ${own}?` })
      .getByRole("button", { name: "Delete" })
      .click();
    await expect(page.getByRole("heading", { level: 2, name: own })).toHaveCount(0);

    await page.goto("/biometrics/tracking-groups/new");
    const newGroup = page.getByRole("form", { name: "New tracking group" });
    await addWater(newGroup);
    await newGroup.getByRole("button", { name: "Save tracking group" }).click();
    await expect(
      page.getByRole("list", { name: `Measures in ${own}` }).getByRole("listitem"),
    ).toHaveText(["Water (glasses)"]);
    await biometricsTab(page, "Measures").click();
    await openFilters(catalogue);
    await catalogue.getByRole("combobox", { name: "Tracking group" }).selectOption(own);
    await expect(catalogue.getByRole("listitem").getByRole("link")).toHaveText([
      /^Water \(glasses\)/,
    ]);
  });
});
