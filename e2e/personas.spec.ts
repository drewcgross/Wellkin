import { expect, test } from "@playwright/test";
import { expectNoAxeViolations } from "./axe.ts";

// Each seeded persona's data loads: Home greets them and Biometrics shows their latest weight.
const personas = [
  { name: "Nova New", weight: null },
  { name: "Sam Sparse", weight: / kg$/ },
  { name: "Lena Long", weight: / kg$/ },
  { name: "Ike Imperial", weight: / lb$/ },
  // Edge's latest weight is the one taken exactly at the anchor.
  { name: "Edie Edge", weight: /^69\.8 kg$/ },
];

test.describe("the dashboard loads for each persona", () => {
  for (const { name, weight } of personas) {
    test(name, async ({ page }) => {
      await page.goto("/");
      await page.getByRole("button", { name: /^DEV · / }).click();
      await page
        .getByRole("region", { name: "Dev user switcher" })
        .getByRole("button", { name: new RegExp(name) })
        .click();

      await expect(page.getByRole("heading", { level: 1, name: `Hello, ${name}` })).toBeVisible();
      await expectNoAxeViolations(page);

      await page.getByRole("link", { name: "Biometrics" }).click();
      const detail = page.getByRole("region", { name: "Weight" });
      await expect(detail.getByRole("form", { name: "Quick log" })).toBeVisible();
      // Other journeys log readings as New, so its seeded emptiness is not asserted here.
      if (weight !== null) {
        await expect(detail.getByText(/^Latest, /)).toBeVisible();
        await expect(detail.getByText(weight).first()).toBeVisible();
        await expect(
          detail.getByRole("region", { name: "Readings" }).getByRole("listitem").first(),
        ).toBeVisible();
      }
      await expectNoAxeViolations(page);
    });
  }
});
