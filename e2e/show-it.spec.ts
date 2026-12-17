import { expect, type Page, test } from "@playwright/test";
import { firstNameOf } from "./greeting.ts";
import { expectNoAxeViolations } from "./axe.ts";
import { versionRow } from "./content-studio.ts";
import { dated, readingRows, recordFromDetail } from "./biometrics.ts";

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

const dockOf = (page: Page) => page.getByRole("complementary", { name: "Page editor" });

async function administration(page: Page, item: string) {
  await page.getByRole("banner").getByRole("button", { name: "Administration" }).click();
  await page.getByRole("menuitem", { name: item }).click();
}

test("Show it shows the remove-reading dialog, and confirming it removes nothing", async ({
  page,
}) => {
  await page.goto("/");
  await switchTo(page, "Alex Admin");
  await page.goto("/biometrics/measurements/waist");
  const readings = page.getByRole("region", { name: "Waist" }).getByRole("region", {
    name: "Readings",
  });
  await recordFromDetail(page, "Waist", "93.3");
  await expect(readingRows(readings).filter({ hasText: "93.3 cm" })).toHaveText([
    dated(/93\.3 cm$/),
  ]);

  await administration(page, "Edit this page");
  const dock = dockOf(page);
  await dock.getByRole("button", { name: "New draft" }).click();
  await page
    .getByRole("dialog", { name: "New draft for Biometrics" })
    .getByRole("button", { name: "Create draft" })
    .click();
  const editing = dock.getByText(/^Editing version \d+$/);
  await expect(editing).toBeVisible();
  const number = (await editing.textContent())?.replace("Editing version ", "") ?? "";

  const alsoShow = dock.getByRole("group", { name: "Dialogs" });
  await alsoShow.getByText("Dialogs", { exact: true }).click();
  await expectNoAxeViolations(page);
  const capabilities: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("/api/capabilities/")) capabilities.push(request.url());
  });
  await alsoShow
    .getByRole("listitem")
    .filter({ hasText: "modules.biometrics.recordings.removeTitle" })
    .getByRole("button", { name: "Show it" })
    .click();
  const shown = page.getByRole("alertdialog", { name: "Remove this reading?" });
  await expectNoAxeViolations(page);
  await shown.getByRole("button", { name: "Remove" }).click();

  await expect(shown).toHaveCount(0);
  await expect(readingRows(readings).filter({ hasText: "93.3 cm" })).toHaveCount(1);
  expect(capabilities.filter((url) => url.includes("deleteReading"))).toEqual([]);
  await page.reload();
  await expect(readingRows(readings).filter({ hasText: "93.3 cm" })).toHaveCount(1);

  // Discarding the draft leaves Biometrics' versions as the specs that follow expect.
  await administration(page, "Content Studio");
  await page
    .getByRole("list", { name: "Content owners" })
    .getByRole("link", { name: "Biometrics", exact: true })
    .click();
  await page.getByRole("button", { name: `Actions for version ${number}` }).click();
  await page.getByRole("menuitem", { name: "Discard draft" }).click();
  await page
    .getByRole("alertdialog", { name: `Discard version ${number}?` })
    .getByRole("button", { name: "Discard draft" })
    .click();
  await expect(versionRow(page, number)).toHaveCount(0);
});
