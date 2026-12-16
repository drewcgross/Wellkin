import { randomUUID } from "node:crypto";
import { expect, type Locator, test } from "@playwright/test";
import { expectNoAxeViolations } from "./axe.ts";
import {
  biometricsTab,
  dated,
  catalogueOfAll,
  groupAction,
  groupMainAction,
  openFilters,
  readingRows,
  recordFromDetail,
  recordingSheet,
} from "./biometrics.ts";

// A user makes a measurement of their own, records it and reviews its history like any other, and adds
// it to a check-in and a tracking group. Custom measurements cannot be deleted and specs share Nova's
// data, so no other spec makes or looks for one.
test.describe("custom measurement", () => {
  test("create a custom measurement, record it, rename it, then check in and group with it", async ({
    page,
  }) => {
    await page.goto("/biometrics");
    await biometricsTab(page, "Measurements").click();
    await page.getByRole("link", { name: "New measurement" }).click();
    const form = page.getByRole("form", { name: "New measurement" });
    await form.getByRole("textbox", { name: "Name" }).fill("Glasses of water");
    await form
      .getByRole("textbox", { name: "Description (optional)" })
      .fill("Full glasses drunk in the day.");
    await form
      .getByRole("combobox", { name: "Measured as" })
      .selectOption("Count (a number of things)");
    await expectNoAxeViolations(page);
    await form.getByRole("button", { name: "Create measurement" }).click();

    const detail = page.getByRole("region", { name: "Glasses of water" });
    await expect(detail.getByText("Full glasses drunk in the day.")).toBeVisible();
    await expect(detail.getByText("No readings yet")).toBeVisible();
    const catalogue = await catalogueOfAll(page);
    await openFilters(catalogue);
    await catalogue.getByRole("combobox", { name: "Standard or custom" }).selectOption("Custom");
    await expect(catalogue.getByRole("link", { name: /^Glasses of water/ })).toBeVisible();

    await recordFromDetail(page, "Glasses of water", "6", { note: "Hot day" });
    const readings = detail.getByRole("region", { name: "Readings" });
    await expect(readingRows(readings)).toHaveText([dated(/\s*Hot day6$/)]);
    // Checked once the toast has faded in, so its contrast is measured at full opacity.
    await expect(
      page
        .getByRole("region", { name: /Notifications/ })
        .getByRole("listitem")
        .last(),
    ).toHaveCSS("opacity", "1");
    await expectNoAxeViolations(page);

    await biometricsTab(page, "History").click();
    const recorded = page.getByRole("article").filter({ hasText: "Hot day" });
    await expect(recorded).toContainText(/Glasses of water.*6/);

    // Renamed, it keeps its readings and shows the new name wherever it appears.
    await biometricsTab(page, "Measurements").click();
    await catalogue.getByRole("link", { name: /^Glasses of water/ }).click();
    await detail.getByRole("link", { name: "Edit measurement" }).click();
    const edit = page.getByRole("form", { name: "Edit measurement" });
    await expect(edit.getByText(/This can't be changed\./)).toBeVisible();
    await edit.getByRole("textbox", { name: "Name" }).fill("Water (glasses)");
    await expectNoAxeViolations(page);
    await edit.getByRole("button", { name: "Save changes" }).click();

    const renamed = page.getByRole("region", { name: "Water (glasses)" });
    await expect(readingRows(renamed.getByRole("region", { name: "Readings" }))).toHaveText([
      dated(/\s*Hot day6$/),
    ]);
    await biometricsTab(page, "History").click();
    await expect(page.getByRole("article").filter({ hasText: "Hot day" })).toContainText(
      /Water \(glasses\).*6/,
    );

    // It joins a check-in and a tracking group like any standard measurement. Both are named for this
    // run; the check-in is deleted again, as the check-in spec expects only the provided ones.
    const own = `Water ${randomUUID().slice(0, 8)}`;
    const addWater = async (editor: Locator) => {
      await editor.getByRole("textbox", { name: "Name" }).fill(own);
      await editor
        .getByRole("combobox", { name: "Add a measurement" })
        .selectOption("Water (glasses)");
      await editor.getByRole("button", { name: "Add", exact: true }).click();
    };
    await page.goto("/biometrics/check-ins/new");
    const newCheckIn = page.getByRole("form", { name: "New check-in" });
    await addWater(newCheckIn);
    await newCheckIn.getByRole("button", { name: "Save check-in" }).click();
    await expect(
      page.getByRole("list", { name: `Measurements in ${own}` }).getByRole("listitem"),
    ).toHaveText(["Water (glasses)"]);
    await groupMainAction(page, own, "Start check-in").click();
    const checkIn = recordingSheet(page, own);
    await checkIn.getByRole("textbox", { name: "Water (glasses)" }).fill("3");
    await checkIn.getByRole("button", { name: "Add a note" }).click();
    await checkIn.getByRole("textbox", { name: "Note (optional)" }).fill("Checked in water");
    await checkIn.getByRole("button", { name: "Save" }).click();
    await expect(checkIn).toBeHidden();
    await biometricsTab(page, "History").click();
    await expect(page.getByRole("article").filter({ hasText: "Checked in water" })).toContainText(
      /Water \(glasses\).*3/,
    );
    await page.goto("/biometrics/check-ins");
    await groupAction(page, own, "Delete");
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
      page.getByRole("list", { name: `Measurements in ${own}` }).getByRole("listitem"),
    ).toHaveText(["Water (glasses)"]);
    await biometricsTab(page, "Measurements").click();
    await openFilters(catalogue);
    await catalogue.getByRole("combobox", { name: "Tracking group" }).selectOption(own);
    await expect(catalogue.getByRole("listitem").getByRole("link")).toHaveText([
      /^Water \(glasses\)/,
    ]);
  });
});
