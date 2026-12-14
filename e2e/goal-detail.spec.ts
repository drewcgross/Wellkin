import { expect, test } from "@playwright/test";
import { expectNoAxeViolations } from "./axe.ts";

test.describe("goal detail", () => {
  test("creating a goal shows it on the chart", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /^DEV · / }).click();
    await page
      .getByRole("region", { name: "Dev user switcher" })
      .getByRole("button", { name: /Sam Sparse/ })
      .click();
    await expect(page.getByRole("heading", { level: 1, name: "Hello, Sam Sparse" })).toBeVisible();

    await page.getByRole("link", { name: "Goals" }).click();
    await page.getByRole("link", { name: "New goal" }).click();
    await page.getByRole("radio", { name: "Waist", exact: true }).click();
    await page.getByRole("textbox", { name: "Target" }).fill("79");
    await page.getByRole("button", { name: "Set goal" }).click();

    // Sparse's waist is above 79 cm, so the goal is to get to or below it.
    await page.getByRole("link", { name: "Waist" }).click();
    await expect(page).toHaveURL(/\/goals\/[0-9a-f-]{36}$/);
    await expect(
      page.getByRole("heading", { level: 1, name: "At or below 79.0 cm" }),
    ).toBeVisible();
    const tiles = page.getByRole("list", { name: "Progress" });
    await expect(tiles.getByRole("listitem", { name: "To go" })).toBeVisible();
    await expect(page.getByRole("region", { name: "History" }).getByRole("listitem")).toHaveText([
      /^Created/,
    ]);

    // Seeded readings sit before the seed anchor: All holds them whatever today is.
    const chart = page.getByRole("region", { name: "Over time" });
    await chart.getByRole("button", { name: "All" }).click();
    await expect(chart.getByText(/^2 readings in all, /)).toBeVisible();
    await expect(chart.getByRole("definition").last()).toHaveText("At or below 79.0 cm");
    await expect(chart.locator(".wk-chart-goal line")).toHaveAttribute(
      "stroke",
      "var(--wk-chart-goal)",
    );
    await expect(chart.locator(".wk-chart-marker line")).toHaveCount(1);
    await expectNoAxeViolations(page);
  });
});
