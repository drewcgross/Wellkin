import { expect, type Page, test } from "./fixtures.ts";
import { firstNameOf } from "./greeting.ts";
import { expectNoAxeViolations } from "./axe.ts";

async function switchTo(page: Page, name: string) {
  await page.getByRole("button", { name: /^DEV · / }).click();
  await page
    .getByRole("tabpanel", { name: "Users" })
    .getByRole("button", { name: new RegExp(name) })
    .click();
  await expect(
    page.getByRole("heading", { level: 1, name: `Hello, ${firstNameOf(name)}` }),
  ).toBeVisible();
}

test("only an administrator sees the Administration menu", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Hello, Nova" })).toBeVisible();
  const administration = page.getByRole("banner").getByRole("button", { name: "Administration" });
  await expect(administration).toHaveCount(0);

  await switchTo(page, "Alex Admin");
  await administration.click();
  await expect(page.getByRole("menuitem")).toHaveText([
    "Training catalogue",
    "Content Studio",
    "Edit this page",
  ]);
  await expectNoAxeViolations(page);
  await page.keyboard.press("Escape");

  await switchTo(page, "Sam Sparse");
  await expect(administration).toHaveCount(0);
});

test("the Content Studio lists every content owner from the registry", async ({ page }) => {
  await page.goto("/");
  await switchTo(page, "Alex Admin");

  await page.getByRole("banner").getByRole("button", { name: "Administration" }).click();
  await page.getByRole("menuitem", { name: "Content Studio" }).click();

  await expect(page.getByRole("heading", { level: 1, name: "Content Studio" })).toBeVisible();
  const owners = page.getByRole("list", { name: "Content owners" }).getByRole("listitem");
  await expect(owners.getByRole("heading", { level: 2 })).toHaveText([
    "Core",
    "Biometrics",
    "Goals",
    "Training",
    "Content management",
    "Account",
  ]);
  await expect(owners.first()).toContainText("Live version: default");
  await expect(owners.first()).toContainText("No drafts");
  await expectNoAxeViolations(page);
});
