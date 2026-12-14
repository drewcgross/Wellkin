import { expect, test } from "@playwright/test";
import { expectNoAxeViolations } from "./axe.ts";

// Spec #51 "Recording": several measures recorded together as one recording, with one note;
// a blank value is not recorded. (Other specs share Nova's measures, so this one asserts only
// on the values it records.)
test.describe("record several measures", () => {
  test("filled-in values are recorded together and each becomes its measure's latest", async ({
    page,
  }) => {
    await page.goto("/biometrics");
    await page.getByRole("link", { name: "Record", exact: true }).click();
    const form = page.getByRole("form", { name: "New recording" });
    await expect(form.getByText("Add the measures you want to record.")).toBeVisible();
    await expectNoAxeViolations(page);

    for (const name of ["Weight", "Body fat", "Waist"]) {
      await form.getByRole("combobox", { name: "Add a measure" }).selectOption(name);
      await form.getByRole("button", { name: "Add" }).click();
    }
    await form.getByRole("textbox", { name: "Weight" }).fill("77.7");
    await form.getByRole("textbox", { name: "Body fat" }).fill("19.5");
    await form.getByRole("textbox", { name: "Note (optional)" }).fill("After the run");
    await expectNoAxeViolations(page);
    await form.getByRole("button", { name: "Save recording" }).click();

    // Saved, it opens the first measure recorded.
    const weight = page.getByRole("region", { name: "Weight" });
    await expect(weight.getByRole("heading", { level: 2, name: "Weight" })).toBeVisible();
    await expect(
      page.getByRole("region", { name: /Notifications/ }).getByText("Recording saved"),
    ).toBeVisible();
    const readings = weight.getByRole("region", { name: "Readings" });
    await expect(readings.getByRole("listitem").first()).toContainText("77.7 kg");
    await expect(readings.getByRole("listitem").first()).toContainText("After the run");

    // The other value shares the recording's note.
    const measures = page.getByRole("navigation", { name: "Measures" });
    await expect(measures.getByRole("link", { name: /^Body fat/ })).toContainText("19.5%");
    await measures.getByRole("link", { name: /^Body fat/ }).click();
    const bodyFat = page.getByRole("region", { name: "Body fat" });
    const first = bodyFat.getByRole("region", { name: "Readings" }).getByRole("listitem").first();
    await expect(first).toContainText("19.5%");
    await expect(first).toContainText("After the run");
  });
});
