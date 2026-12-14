import { expect, test } from "@playwright/test";
import { expectNoAxeViolations } from "./axe.ts";
import { biometricsTab, catalogueOfAll, recordFromDetail } from "./biometrics.ts";

// A derived value is unavailable while an input is missing, appears with its inputs' values once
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
    await biometricsTab(page, "Measurements").click();
    const measures = await catalogueOfAll(page);
    await measures.getByRole("link", { name: /^BMI/ }).click();
    const bmi = page.getByRole("region", { name: "BMI" });
    await expect(bmi.getByText("Unavailable")).toBeVisible();
    await expect(bmi.getByText("Height: no readings yet")).toBeVisible();
    await expect(bmi.getByText(/^Weight \d+\.\d kg$/)).toBeVisible();
    // Calculated, never recorded: no Record action.
    await expect(bmi.getByRole("link", { name: "Record reading" })).toHaveCount(0);
    await expectNoAxeViolations(page);

    await measures.getByRole("link", { name: /^Height/ }).click();
    const height = page.getByRole("region", { name: "Height" });
    await expect(height.getByRole("heading", { level: 2, name: "Height" })).toBeVisible();
    await recordFromDetail(page, "Height", "175");

    await measures.getByRole("link", { name: /^BMI/ }).click();
    // BMI is shown bare, with no unit. The first match is the value; the chart axis labels follow.
    await expect(bmi.getByText(/^\d+\.\d$/).first()).toBeVisible();
    await expect(bmi.getByText("Height 175.0 cm")).toBeVisible();
    await expect(bmi.getByText("Unavailable")).toHaveCount(0);
    await expect(bmi.getByRole("region", { name: "BMI over time" })).toBeVisible();
    await expect(measures.getByRole("link", { name: /^BMI/ })).toHaveText(/^BMI\s*\d+\.\d$/);
    await expectNoAxeViolations(page);

    // Its Overview card lists the values it was calculated from.
    await biometricsTab(page, "Overview").click();
    const card = page
      .getByRole("region", { name: "Your measurements" })
      .getByRole("link", { name: /^BMI/ });
    await expect(card).toContainText("Height 175.0 cm");
    await expect(card).toContainText(/Weight \d+\.\d kg/);
    await expectNoAxeViolations(page);

    await page.getByRole("link", { name: "Goals" }).click();
    await page.getByRole("link", { name: "New goal" }).click();
    await page.getByRole("radio", { name: /^BMI/ }).click();
    // Sam's BMI is above 20 (about 75 kg at 1.75 m), so the goal is to get to or below it.
    await page.getByRole("textbox", { name: "Target" }).fill("20");
    await page.getByRole("button", { name: "Set goal" }).click();
    await page.getByRole("link", { name: "BMI" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "At or below 20.0" })).toBeVisible();
    await expect(
      page.getByRole("list", { name: "Progress" }).getByRole("listitem", { name: "To go" }),
    ).toBeVisible();
    await expectNoAxeViolations(page);
  });
});
