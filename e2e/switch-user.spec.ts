import { expect, test } from "@playwright/test";
import { expectNoAxeViolations } from "./axe.ts";

test.describe("switch user", () => {
  test("a fresh browser lands on the first persona's Home", async ({ page }) => {
    await page.goto("/");

    await expect(page.getByRole("heading", { level: 1, name: "Hello, Nova New" })).toBeVisible();
    await expect(page.getByRole("button", { name: "DEV · Nova New" })).toBeVisible();
    await expectNoAxeViolations(page);
  });

  test("switching from Settings returns Home as the chosen persona", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1, name: "Hello, Nova New" })).toBeVisible();

    await page.getByRole("link", { name: "Settings" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Settings" })).toBeVisible();
    await expectNoAxeViolations(page);

    await page.getByRole("button", { name: "DEV · Nova New" }).click();
    const switcher = page.getByRole("region", { name: "Dev user switcher" });
    await expect(switcher.getByRole("button")).toHaveCount(5);
    await expectNoAxeViolations(page);
    await switcher.getByRole("button", { name: /Ike Imperial/ }).click();

    await expect(page).toHaveURL("/");
    await expect(
      page.getByRole("heading", { level: 1, name: "Hello, Ike Imperial" }),
    ).toBeVisible();
    await expectNoAxeViolations(page);
  });

  test("switching while on Home shows the new persona, not the cached one", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1, name: "Hello, Nova New" })).toBeVisible();

    await page.getByRole("button", { name: "DEV · Nova New" }).click();
    await page
      .getByRole("region", { name: "Dev user switcher" })
      .getByRole("button", { name: /Lena Long/ })
      .click();

    await expect(page.getByRole("heading", { level: 1, name: "Hello, Lena Long" })).toBeVisible();
    await page.reload();
    await expect(page.getByRole("heading", { level: 1, name: "Hello, Lena Long" })).toBeVisible();
    await expectNoAxeViolations(page);
  });
});
