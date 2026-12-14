import { expect, test } from "@playwright/test";
import { expectNoAxeViolations } from "./axe.ts";
import { biometricsTab } from "./biometrics.ts";

// A user configures the daily check-in, records only some of its measures with one note, and
// reviews the recording later; nothing is ever due or missed. Other specs share Nova's measures, so
// this one finds its readings by their note.
test.describe("check-in", () => {
  test("a partly filled daily check-in records only what was filled in", async ({ page }) => {
    await page.goto("/biometrics");
    await biometricsTab(page, "Check-ins & tracking groups").click();
    await expect(
      page.getByRole("heading", { level: 1, name: "Check-ins & tracking groups" }),
    ).toBeVisible();
    const checkIns = page.getByRole("region", { name: "Check-ins" });
    await expect(checkIns.getByText("What I record together")).toBeVisible();
    await expect(checkIns.getByRole("heading", { level: 3 })).toHaveText([
      "Daily check-in",
      "Weekly check-in",
      "Recovery check-in",
    ]);
    await expect(page.getByRole("main")).not.toContainText(/missed|overdue|streak|complete/i);
    await expectNoAxeViolations(page);

    // Configure: the daily check-in also records body fat and waist.
    await page.getByRole("link", { name: "Edit Daily check-in" }).click();
    const editor = page.getByRole("form", { name: "Edit check-in" });
    for (const name of ["Body fat", "Waist"]) {
      await editor.getByRole("combobox", { name: "Add a measure" }).selectOption(name);
      await editor.getByRole("button", { name: "Add" }).click();
    }
    await expectNoAxeViolations(page);
    await editor.getByRole("button", { name: "Save check-in" }).click();
    await expect(
      page.getByRole("list", { name: "Measures in Daily check-in" }).getByRole("listitem"),
    ).toHaveText(["Weight", "Resting heart rate", "Body fat", "Waist"]);

    // Perform it with only body fat filled in, and one note.
    await page.getByRole("link", { name: "Start Daily check-in" }).click();
    const form = page.getByRole("form", { name: "Daily check-in" });
    for (const name of ["Weight", "Resting heart rate", "Body fat", "Waist"]) {
      await expect(form.getByRole("textbox", { name })).toHaveValue("");
    }
    await form.getByRole("textbox", { name: "Body fat" }).fill("18.5");
    await form.getByRole("textbox", { name: "Note (optional)" }).fill("Daily, partly");
    await expectNoAxeViolations(page);
    await form.getByRole("button", { name: "Save recording" }).click();

    // Review: the history shows one recording with only body fat, and the note.
    await expect(page.getByRole("region", { name: "Body fat" })).toBeVisible();
    await biometricsTab(page, "Recordings").click();
    const recorded = page.getByRole("article").filter({ hasText: "Daily, partly" });
    await expect(recorded).toHaveCount(1);
    await expect(recorded).toContainText(/Body fat\s*18\.5\s*%/);
    await expect(recorded).not.toContainText(/Weight|Resting heart rate|Waist/);
    await expectNoAxeViolations(page);

    // Leaving a check-in unperformed creates no obligation either.
    await page.goto("/biometrics/check-ins");
    await expect(page.getByRole("heading", { level: 3, name: "Weekly check-in" })).toBeVisible();
    await expect(page.getByRole("main")).not.toContainText(/missed|overdue|streak|complete/i);
  });
});
