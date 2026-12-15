import { expect, type Page, test } from "@playwright/test";
import { expectNoAxeViolations } from "./axe.ts";

async function switchTo(page: Page, name: string) {
  await page.getByRole("button", { name: /^DEV · / }).click();
  await page
    .getByRole("region", { name: "Dev user switcher" })
    .getByRole("button", { name: new RegExp(name) })
    .click();
  await expect(page.getByRole("heading", { level: 1, name: `Hello, ${name}` })).toBeVisible();
}

test("only an administrator sees the Administration menu", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Hello, Nova New" })).toBeVisible();
  const administration = page.getByRole("banner").getByRole("button", { name: "Administration" });
  await expect(administration).toHaveCount(0);

  await switchTo(page, "Alex Admin");
  await administration.click();
  await expect(page.getByRole("menuitem", { name: "No administration tools yet" })).toHaveAttribute(
    "aria-disabled",
    "true",
  );
  await expectNoAxeViolations(page);
  await page.keyboard.press("Escape");

  await switchTo(page, "Sam Sparse");
  await expect(administration).toHaveCount(0);
});
