import { expect, type Page, test } from "@playwright/test";
import { expectNoAxeViolations } from "./axe.ts";
import { restoreContentAfterEach } from "./restore.ts";

restoreContentAfterEach();

async function openContentStudioAsAdministrator(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: /^DEV · / }).click();
  await page
    .getByRole("tabpanel", { name: "Users" })
    .getByRole("button", { name: /Alex Admin/ })
    .click();
  await expect(page.getByRole("heading", { level: 1, name: "Hello, Alex" })).toBeVisible();
  await page.getByRole("banner").getByRole("button", { name: "Administration" }).click();
  await page.getByRole("menuitem", { name: "Content Studio" }).click();
}

test("an administrator creates, describes and discards a draft of an owner", async ({ page }) => {
  await openContentStudioAsAdministrator(page);
  const goals = page
    .getByRole("list", { name: "Content owners" })
    .getByRole("listitem")
    .filter({
      has: page.getByRole("heading", { name: "Goals" }),
    });
  await expect(goals).toContainText("No drafts");
  await goals.getByRole("link", { name: "Goals" }).click();

  await expect(page.getByRole("heading", { level: 1, name: "Goals versions" })).toBeVisible();
  await page.getByRole("button", { name: "New draft" }).click();
  const sheet = page.getByRole("dialog", { name: "New draft for Goals" });
  await sheet.getByRole("textbox", { name: "Description (optional)" }).fill("Plainer goal wording");
  await sheet.getByRole("button", { name: "Create draft" }).click();

  const table = page.getByRole("table", { name: "Versions" });
  const draft = table.getByRole("row").filter({ hasText: "Plainer goal wording" });
  await expect(draft).toContainText("Draft");
  await expectNoAxeViolations(page);
  const number = (await draft.getByRole("rowheader").textContent())?.replace("v", "") ?? "";

  await draft.getByRole("button", { name: `Actions for version ${number}` }).click();
  await page.getByRole("menuitem", { name: "Edit description" }).click();
  const describe = page.getByRole("dialog", { name: `Edit the description of version ${number}` });
  await describe.getByRole("textbox", { name: "Description (optional)" }).fill("Clearer goals");
  await describe.getByRole("button", { name: "Save description" }).click();
  await expect(table.getByRole("row").filter({ hasText: "Clearer goals" })).toBeVisible();

  await page.getByRole("navigation", { name: "Breadcrumb" }).getByRole("link").click();
  await expect(goals).toContainText("1 draft");
  await expectNoAxeViolations(page);

  await goals.getByRole("link", { name: "Goals" }).click();
  await table
    .getByRole("row")
    .filter({ hasText: "Clearer goals" })
    .getByRole("button", { name: `Actions for version ${number}` })
    .click();
  await page.getByRole("menuitem", { name: "Discard draft" }).click();
  await page
    .getByRole("alertdialog", { name: `Discard version ${number}?` })
    .getByRole("button", { name: "Discard draft" })
    .click();
  await expect(page.getByText(`Version ${number} discarded`)).toBeVisible();
  await expect(table.getByRole("row").filter({ hasText: "Clearer goals" })).toHaveCount(0);
});
