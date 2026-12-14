import { expect, test } from "@playwright/test";
import { expectNoAxeViolations } from "./axe.ts";
import { biometricsTab } from "./biometrics.ts";

// A derived value is unavailable while an input is missing, appears with its inputs' dates once
// they exist, and can be a goal. Sam Sparse has weights and waists but no height, and no other spec
// records one for Sam.
test.describe("derived measure", () => {
  test("BMI is unavailable without a height, then calculated, and usable in a goal", async ({
    page,
  }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /^DEV · / }).click();
    await page
      .getByRole("region", { name: "Dev user switcher" })
      .getByRole("button", { name: /Sam Sparse/ })
      .click();
    await expect(page.getByRole("heading", { level: 1, name: "Hello, Sam Sparse" })).toBeVisible();

    await page.getByRole("link", { name: "Biometrics" }).click();
    await biometricsTab(page, "Measures").click();
    const measures = page.getByRole("navigation", { name: "Measures" });
    await measures.getByRole("link", { name: /^BMI/ }).click();
    const bmi = page.getByRole("region", { name: "BMI" });
    await expect(bmi.getByText("Unavailable")).toBeVisible();
    await expect(bmi.getByText("Height: no readings yet")).toBeVisible();
    await expect(bmi.getByText(/^Weight: /)).toBeVisible();
    // Calculated, never recorded: no Quick log.
    await expect(bmi.getByRole("form", { name: "Quick log" })).toHaveCount(0);
    await expectNoAxeViolations(page);

    await measures.getByRole("link", { name: /^Height/ }).click();
    const height = page.getByRole("region", { name: "Height" });
    const form = height.getByRole("form", { name: "Quick log" });
    await form.getByRole("textbox", { name: "Height" }).fill("175");
    await form.getByRole("button", { name: "Log reading" }).click();
    await expect(form.getByRole("button", { name: "Saved" })).toBeVisible();

    await measures.getByRole("link", { name: /^BMI/ }).click();
    // The first match is the value; the chart axis labels follow.
    await expect(bmi.getByText(/^\d+\.\d kg\/m²$/).first()).toBeVisible();
    await expect(bmi.getByText(/^Height: /)).toBeVisible();
    await expect(bmi.getByText("Unavailable")).toHaveCount(0);
    await expect(bmi.getByRole("region", { name: "Over time" })).toBeVisible();
    await expect(measures.getByRole("link", { name: /^BMI/ })).toContainText("kg/m²");
    await expectNoAxeViolations(page);

    await page.getByRole("link", { name: "Goals" }).click();
    await page.getByRole("link", { name: "New goal" }).click();
    await page.getByRole("radio", { name: /^BMI/ }).click();
    // Sam's BMI is above 20 (about 75 kg at 1.75 m), so the goal is to get to or below it.
    await page.getByRole("textbox", { name: "Target" }).fill("20");
    await page.getByRole("button", { name: "Set goal" }).click();
    await page.getByRole("link", { name: "BMI" }).click();
    await expect(
      page.getByRole("heading", { level: 1, name: "At or below 20.0 kg/m²" }),
    ).toBeVisible();
    await expect(
      page.getByRole("list", { name: "Progress" }).getByRole("listitem", { name: "To go" }),
    ).toBeVisible();
    await expectNoAxeViolations(page);
  });
});
