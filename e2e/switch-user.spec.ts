import { expect, test } from "./fixtures.ts";
import { openFromUserMenu } from "./account.ts";
import { expectNoAxeViolations } from "./axe.ts";

// Switching is kept in the browser, which each journey starts afresh, so they can run on
// different workers at once.
test.describe.configure({ mode: "parallel" });

test.describe("switch user", () => {
  test("a fresh browser lands on the first persona's Home", async ({ page }) => {
    await page.goto("/");

    await expect(page.getByRole("heading", { level: 1, name: "Hello, Nova" })).toBeVisible();
    await expect(page.getByRole("button", { name: "DEV · Nova New" })).toBeVisible();
    await expectNoAxeViolations(page);
  });

  test("switching from Preferences returns Home as the chosen persona", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1, name: "Hello, Nova" })).toBeVisible();

    await openFromUserMenu(page, "Preferences");
    await expect(page.getByRole("heading", { level: 2, name: "Preferences" })).toBeVisible();
    await expectNoAxeViolations(page);

    await page.getByRole("button", { name: "DEV · Nova New" }).click();
    const switcher = page.getByRole("tabpanel", { name: "Users" });
    await expect(switcher.getByRole("button")).toHaveCount(6);
    await expectNoAxeViolations(page);
    await switcher.getByRole("button", { name: /Ike Imperial/ }).click();

    await expect(page).toHaveURL("/");
    await expect(page.getByRole("heading", { level: 1, name: "Hello, Ike" })).toBeVisible();
    await expectNoAxeViolations(page);
  });

  test("switching while on Home shows the new persona, not the cached one", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1, name: "Hello, Nova" })).toBeVisible();

    await page.getByRole("button", { name: "DEV · Nova New" }).click();
    await page
      .getByRole("tabpanel", { name: "Users" })
      .getByRole("button", { name: /Lena Long/ })
      .click();

    await expect(page.getByRole("heading", { level: 1, name: "Hello, Lena" })).toBeVisible();
    await page.reload();
    await expect(page.getByRole("heading", { level: 1, name: "Hello, Lena" })).toBeVisible();
    await expectNoAxeViolations(page);
  });
});
