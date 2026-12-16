import { expect, test } from "@playwright/test";
import { expectNoAxeViolations } from "./axe.ts";
import { biometricsTab, groupMainAction, recordingSheet } from "./biometrics.ts";

// A user configures the daily check-in, records only some of its measurements with one note, and
// reviews the recording later; nothing is ever due or missed. Other specs share Nova's measurements, so
// this one finds its readings by their note.
test.describe("check-in", () => {
  test("a partly filled daily check-in records only what was filled in", async ({ page }) => {
    await page.goto("/biometrics");
    await biometricsTab(page, "Groups").click();
    await expect(
      page.getByRole("heading", { level: 2, name: "Groups", exact: true }),
    ).toBeVisible();
    const checkIns = page.getByRole("region", { name: "Check-ins" });
    await expect(checkIns.getByText("What I record together")).toBeVisible();
    await expect(checkIns.getByRole("heading", { level: 3 })).toHaveText([
      "Daily check-in",
      "Weekly check-in",
      "Recovery check-in",
    ]);
    await expect(page.getByRole("main")).not.toContainText(/missed|overdue|streak|complete/i);
    // A provided check-in is described by its default until the user describes it; its
    // measurements show as well.
    await expect(checkIns.getByText("Everyday measurements")).toBeVisible();
    await expect(
      page.getByRole("list", { name: "Measurements in Daily check-in" }).getByRole("listitem"),
    ).toHaveText(["Weight", "Resting heart rate"]);
    await expectNoAxeViolations(page);

    // Configure: the daily check-in also records body fat and waist, and loses its description.
    // Its actions sit in its ⋯ menu, reachable by keyboard.
    await page.getByRole("button", { name: "Actions for Daily check-in", exact: true }).focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("menuitem", { name: "Edit" })).toBeFocused();
    await expectNoAxeViolations(page);
    await page.keyboard.press("Enter");
    const editor = page.getByRole("form", { name: "Edit check-in" });
    for (const name of ["Body fat", "Waist"]) {
      await editor.getByRole("combobox", { name: "Add a measurement" }).selectOption(name);
      await editor.getByRole("button", { name: "Add" }).click();
    }
    const description = editor.getByRole("textbox", { name: "Description (optional)" });
    await expect(description).toHaveValue("Everyday measurements");
    await description.fill("");
    await expectNoAxeViolations(page);
    await editor.getByRole("button", { name: "Save check-in" }).click();
    await expect(
      page.getByRole("list", { name: "Measurements in Daily check-in" }).getByRole("listitem"),
    ).toHaveText(["Weight", "Resting heart rate", "Body fat", "Waist"]);

    // Perform it with only body fat filled in, and one note. Start opens the recording sheet over
    // this page, with the check-in's measurements; saving leaves the user here.
    await groupMainAction(page, "Daily check-in", "Start check-in").click();
    const sheet = recordingSheet(page, "Daily check-in");
    for (const name of ["Weight", "Resting heart rate", "Body fat", "Waist"]) {
      await expect(sheet.getByRole("textbox", { name, exact: true })).toHaveValue("");
    }
    await sheet.getByRole("textbox", { name: "Body fat", exact: true }).fill("18.5");
    await sheet.getByRole("button", { name: "Add a note" }).click();
    await sheet.getByRole("textbox", { name: "Note (optional)" }).fill("Daily, partly");
    await expectNoAxeViolations(page);
    await sheet.getByRole("button", { name: "Save" }).click();
    await expect(sheet).toBeHidden();
    await expect(page.getByText("1 reading saved")).toBeVisible();

    // Review: the history shows one recording with only body fat, and the note.
    await biometricsTab(page, "History").click();
    const recorded = page.getByRole("article").filter({ hasText: "Daily, partly" });
    await expect(recorded).toHaveCount(1);
    await expect(recorded).toContainText(/Body fat.*18\.5\s*%/);
    await expect(recorded).not.toContainText(/Weight|Resting heart rate|Waist/);
    await expectNoAxeViolations(page);

    // Leaving a check-in unperformed creates no obligation either.
    await page.goto("/biometrics/check-ins");
    await expect(page.getByRole("heading", { level: 3, name: "Weekly check-in" })).toBeVisible();
    await expect(page.getByRole("main")).not.toContainText(/missed|overdue|streak|complete/i);
  });
});
