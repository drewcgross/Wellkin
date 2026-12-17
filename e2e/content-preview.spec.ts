import { expect, type Page, test } from "@playwright/test";
import { openFromUserMenu } from "./account.ts";
import { firstNameOf } from "./greeting.ts";
import { expectNoAxeViolations } from "./axe.ts";
import { openVersion } from "./content-studio.ts";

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

async function openVersions(page: Page, owner: string) {
  await page.getByRole("banner").getByRole("button", { name: "Administration" }).click();
  await page.getByRole("menuitem", { name: "Content Studio" }).click();
  await page
    .getByRole("list", { name: "Content owners" })
    .getByRole("link", { name: owner, exact: true })
    .click();
  await expect(page.getByRole("heading", { level: 1, name: `${owner} versions` })).toBeVisible();
}

const versionRow = (page: Page, description: string) =>
  page.getByRole("table", { name: "Versions" }).getByRole("row").filter({ hasText: description });

/** Creates a draft described `description`; its number. */
async function newDraft(page: Page, owner: string, description: string) {
  await page.getByRole("button", { name: "New draft" }).click();
  const sheet = page.getByRole("dialog", { name: `New draft for ${owner}` });
  await sheet.getByRole("textbox", { name: "Description (optional)" }).fill(description);
  await sheet.getByRole("button", { name: "Create draft" }).click();
  const row = versionRow(page, description);
  return (await row.getByRole("rowheader").textContent())?.replace("v", "") ?? "";
}

/** In draft `number`'s content entries, customizes `key` from `from` to `to` (null resets it). */
async function customize(page: Page, number: string, key: string, from: string, to: string | null) {
  await openVersion(page, number);
  await page.getByRole("searchbox", { name: "Search by wording or key" }).fill(key);
  await page.getByRole("button", { name: from, exact: true }).click();
  const editor = page.getByRole("dialog", { name: "Edit content" });
  if (to === null) {
    await editor.getByRole("button", { name: "Reset to default" }).click();
  } else {
    await editor.getByRole("textbox", { name: `Wording in version ${number}` }).fill(to);
    await editor.getByRole("button", { name: "Save" }).click();
  }
  await expect(editor).toHaveCount(0);
  await page.getByRole("navigation", { name: "Breadcrumb" }).getByRole("link").nth(1).click();
}

async function preview(page: Page, number: string) {
  await page.getByRole("button", { name: `Actions for version ${number}` }).click();
  await page.getByRole("menuitem", { name: "Preview" }).click();
}

const previewBanner = (page: Page) => page.getByRole("region", { name: "Content preview" });
const rail = (page: Page) => page.getByRole("navigation", { name: "Main", exact: true });

test("an administrator previews an owner's versions, then publishes from the preview", async ({
  page,
}) => {
  await page.goto("/");
  await switchTo(page, "Alex Admin");

  // A module's preview shows its draft wording on its own pages only.
  await openVersions(page, "Goals");
  const goals = await newDraft(page, "Goals", "Preview naming");
  await customize(page, goals, "modules.goals.name", "Goals", "Aims");
  await preview(page, goals);
  await expect(previewBanner(page)).toContainText(`Previewing version ${goals}`);
  await expect(previewBanner(page)).toContainText("Draft");
  await expect(rail(page).getByRole("link", { name: "Aims" })).toBeVisible();
  await expectNoAxeViolations(page);
  await page.getByRole("link", { name: "New goal" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "New goal" })).toBeVisible();
  await expect(previewBanner(page)).toBeVisible();
  await rail(page).getByRole("link", { name: "Home" }).click();
  await expect(previewBanner(page)).toHaveCount(0);
  await expect(rail(page).getByRole("link", { name: "Goals" })).toBeVisible();

  // A core preview persists on every owner's pages, until exited.
  await openVersions(page, "Core");
  const core = await newDraft(page, "Core", "Preview start");
  await customize(page, core, "core.nav.home", "Home", "Start");
  await customize(page, core, "core.preferences.saved", "Preferences saved", "Preferences stored");
  await preview(page, core);
  await expect(rail(page).getByRole("link", { name: "Start" })).toBeVisible();
  // A notification the page raises reads in the previewed wording too.
  await openFromUserMenu(page, "Preferences");
  for (const system of [/Imperial/, /Metric/]) {
    await page.getByRole("radio", { name: system }).check();
    await page.getByRole("button", { name: "Save" }).click();
    const saved = page
      .getByRole("region", { name: /Notifications/ })
      .getByText("Preferences stored");
    await expect(saved.first()).toBeVisible();
  }
  await rail(page).getByRole("link", { name: "Goals" }).click();
  await expect(previewBanner(page)).toContainText(`Previewing version ${core}`);
  await expect(rail(page).getByRole("link", { name: "Start" })).toBeVisible();
  await previewBanner(page).getByRole("button", { name: "Exit preview" }).click();
  await expect(previewBanner(page)).toHaveCount(0);
  await expect(rail(page).getByRole("link", { name: "Home" })).toBeVisible();
  await openVersions(page, "Core");
  await page.getByRole("button", { name: `Actions for version ${core}` }).click();
  await page.getByRole("menuitem", { name: "Discard draft" }).click();
  await page
    .getByRole("alertdialog", { name: `Discard version ${core}?` })
    .getByRole("button", { name: "Discard draft" })
    .click();
  await expect(versionRow(page, "Preview start")).toHaveCount(0);

  // Publishing from the banner ends the preview, and the wording is live.
  await openVersions(page, "Goals");
  await preview(page, goals);
  await previewBanner(page).getByRole("button", { name: "Publish" }).click();
  const sheet = page.getByRole("dialog", { name: `Publish version ${goals} for Aims` });
  await expect(sheet.getByRole("heading", { name: "1 content entry changed" })).toBeVisible();
  await sheet.getByRole("button", { name: "Publish" }).click();
  await expect(previewBanner(page)).toHaveCount(0);
  await expect(rail(page).getByRole("link", { name: "Aims" })).toBeVisible();
  // The publish toast covers the Administration menu's first item; close it as a user would.
  const toasts = page.getByRole("region", { name: /Notifications/ });
  await toasts.getByRole("button", { name: "Dismiss" }).click();
  await expect(toasts.getByRole("listitem")).toHaveCount(0);

  // Publishing a reset leaves Goals' wording as it was for the specs that follow.
  await openVersions(page, "Aims");
  const reset = await newDraft(page, "Aims", "Default naming");
  await customize(page, reset, "modules.goals.name", "Aims", null);
  await page.getByRole("button", { name: `Actions for version ${reset}` }).click();
  await page.getByRole("menuitem", { name: "Publish" }).click();
  await page
    .getByRole("dialog", { name: `Publish version ${reset} for Aims` })
    .getByRole("button", { name: "Publish" })
    .click();
  await expect(rail(page).getByRole("link", { name: "Goals" })).toBeVisible();
});
