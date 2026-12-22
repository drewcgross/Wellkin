import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "./fixtures.ts";
import { expectNoAxeViolations } from "./axe.ts";
import { rail } from "./frame.ts";
import { firstNameOf } from "./greeting.ts";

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

test.describe("Training catalogue", () => {
  test.describe.configure({ mode: "parallel" });

  test("an administrator adds equipment from the Administration menu", async ({ page }) => {
    await page.goto("/");
    await switchTo(page, "Alex Admin");

    await page.getByRole("banner").getByRole("button", { name: "Administration" }).click();
    await page.getByRole("menuitem", { name: "Training catalogue" }).click();
    await expect(page).toHaveURL(/\/training\/administration\/equipment$/);
    await expect(page.getByRole("heading", { level: 1, name: "Training catalogue" })).toBeVisible();
    // In the normal frame, under Training's rail entry.
    await expect(rail(page).getByRole("link", { name: "Training" })).toHaveAttribute(
      "aria-current",
      "page",
    );

    // Unique per run: the worker's database outlives the test.
    const name = `Sandbag ${randomUUID().slice(0, 8)}`;
    await page.getByRole("button", { name: "Add equipment" }).click();
    const dialog = page.getByRole("dialog", { name: "Add equipment" });
    await dialog.getByRole("textbox", { name: "Name" }).fill(name);
    await dialog.getByRole("button", { name: "Add" }).click();

    await expect(dialog).toBeHidden();
    await expect(page.getByRole("list", { name: "Equipment" }).getByText(name)).toBeVisible();
    await expectNoAxeViolations(page);
  });

  test("someone who isn't an administrator finds nothing at its address", async ({ page }) => {
    await page.goto("/");
    await switchTo(page, "Sam Sparse");

    await page.goto("/training/administration/equipment");

    await expect(page.getByRole("heading", { level: 1, name: "Page not found" })).toBeVisible();
    await expect(page.getByRole("list", { name: "Equipment" })).toHaveCount(0);
  });
});
